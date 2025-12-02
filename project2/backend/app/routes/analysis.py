"""
Graph Analysis API endpoints
"""
from fastapi import APIRouter, HTTPException, Query, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional, Dict, Any
import networkx as nx
import json
import logging

from app.config import settings
from app.database import get_db
from app.models import Job, JobStatus
from app.routes.graph import generate_graph
from app.storage import storage

logger = logging.getLogger(__name__)
router = APIRouter()

async def load_graph_data(job_id: str, db: AsyncSession) -> nx.Graph:
    """Load graph data for a job and convert to NetworkX graph"""
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    if job.status != JobStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Job not completed")
    
    if not job.result_path:
        raise HTTPException(status_code=404, detail="No results available")
    
    # Load results from storage
    try:
        result_object = job.result_path.split('/', 1)[1]
        data = await storage.download_file(result_object)
        results = json.loads(data.decode('utf-8'))
    except Exception as e:
        logger.error(f"Error loading results: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to load results: {str(e)}")
    
    # Generate graph using graph.py logic
    logger.info(f"Generating graph for analysis from job {job_id}")
    graph_data = await generate_graph(results)
    
    # Build NetworkX graph from generated nodes and links
    G = nx.Graph()
    
    # Add nodes
    for node in graph_data.get('nodes', []):
        G.add_node(
            node['id'],
            label=node.get('label', ''),
            type=node.get('type', 'unknown'),
            size=node.get('properties', {}).get('size', 10),
            confidence=node.get('properties', {}).get('confidence', 1.0)
        )
    
    # Add edges
    for edge in graph_data.get('links', []):
        G.add_edge(
            edge['source'],
            edge['target'],
            type=edge.get('label', 'unknown'),
            weight=edge.get('weight', 1.0)
        )
    
    logger.info(f"Built NetworkX graph with {G.number_of_nodes()} nodes and {G.number_of_edges()} edges")
    return G


@router.get("/analysis/key-factors")
async def get_key_factors(
    job_id: str = Query(..., description="Job ID"),
    top: int = Query(10, ge=1, le=50, description="Number of top factors to return"),
    db: AsyncSession = Depends(get_db)
):
    """Get key factors (most important nodes) in the network"""
    try:
        G = await load_graph_data(job_id, db)
        
        if len(G.nodes()) == 0:
            return {"key_factors": []}
        
        # Calculate various centrality measures
        degree_centrality = nx.degree_centrality(G)
        
        # Calculate betweenness if graph has enough nodes
        if len(G.nodes()) > 2:
            betweenness_centrality = nx.betweenness_centrality(G)
        else:
            betweenness_centrality = {node: 0 for node in G.nodes()}
        
        # Calculate importance score (combination of degree and betweenness)
        importance_scores = {}
        for node in G.nodes():
            degree_score = degree_centrality.get(node, 0)
            betweenness_score = betweenness_centrality.get(node, 0)
            importance_scores[node] = degree_score * 0.6 + betweenness_score * 0.4
        
        # Sort by importance
        sorted_nodes = sorted(importance_scores.items(), key=lambda x: x[1], reverse=True)[:top]
        
        key_factors = []
        for node_id, score in sorted_nodes:
            node_data = G.nodes[node_id]
            degree = G.degree(node_id)
            
            reason = f"높은 연결성 ({degree}개 연결)"
            if betweenness_centrality.get(node_id, 0) > 0.1:
                reason += ", 중요한 중개자 역할"
            
            key_factors.append({
                "id": node_id,
                "label": node_data.get('label', node_id),
                "type": node_data.get('type', 'unknown'),
                "degree": degree,
                "importance_score": float(score),
                "reason": reason
            })
        
        return {"key_factors": key_factors}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@router.get("/analysis/centrality")
async def get_centrality_analysis(
    job_id: str = Query(..., description="Job ID"),
    db: AsyncSession = Depends(get_db)
):
    """Get centrality analysis for all nodes"""
    try:
        G = await load_graph_data(job_id, db)
        
        if len(G.nodes()) == 0:
            return {
                "degree": {},
                "betweenness": {},
                "closeness": {},
                "eigenvector": {}
            }
        
        # Calculate centralities
        degree = nx.degree_centrality(G)
        
        # Betweenness (requires at least 3 nodes)
        if len(G.nodes()) > 2:
            betweenness = nx.betweenness_centrality(G)
        else:
            betweenness = {node: 0 for node in G.nodes()}
        
        # Closeness (requires connected graph)
        if nx.is_connected(G) and len(G.nodes()) > 1:
            closeness = nx.closeness_centrality(G)
        else:
            closeness = {node: 0 for node in G.nodes()}
        
        # Eigenvector (may fail for disconnected graphs)
        try:
            eigenvector = nx.eigenvector_centrality(G, max_iter=100)
        except:
            eigenvector = {node: 0 for node in G.nodes()}
        
        return {
            "degree": {str(k): float(v) for k, v in degree.items()},
            "betweenness": {str(k): float(v) for k, v in betweenness.items()},
            "closeness": {str(k): float(v) for k, v in closeness.items()},
            "eigenvector": {str(k): float(v) for k, v in eigenvector.items()}
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@router.get("/analysis/communities")
async def get_community_analysis(
    job_id: str = Query(..., description="Job ID"),
    db: AsyncSession = Depends(get_db)
):
    """Get community detection analysis"""
    try:
        G = await load_graph_data(job_id, db)
        
        if len(G.nodes()) == 0:
            return {
                "num_communities": 0,
                "communities": {},
                "community_sizes": {}
            }
        
        # Use Louvain community detection
        from networkx.algorithms import community as nx_comm
        communities = nx_comm.greedy_modularity_communities(G)
        
        # Build community mapping
        node_to_community = {}
        community_sizes = {}
        
        for idx, comm in enumerate(communities):
            community_sizes[str(idx)] = len(comm)
            for node in comm:
                node_to_community[str(node)] = idx
        
        return {
            "num_communities": len(communities),
            "communities": node_to_community,
            "community_sizes": community_sizes
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@router.get("/analysis/paths")
async def get_path_analysis(
    job_id: str = Query(..., description="Job ID"),
    db: AsyncSession = Depends(get_db)
):
    """Get path analysis (shortest paths, diameter, etc.)"""
    try:
        G = await load_graph_data(job_id, db)
        
        if len(G.nodes()) == 0:
            return {
                "average_path_length": 0,
                "diameter": 0,
                "key_paths": []
            }
        
        # Check if graph is connected
        if not nx.is_connected(G):
            # Get largest component
            largest_cc = max(nx.connected_components(G), key=len)
            G = G.subgraph(largest_cc).copy()
        
        # Calculate metrics
        if len(G.nodes()) > 1:
            avg_path_length = nx.average_shortest_path_length(G)
            diameter = nx.diameter(G)
            
            # Find some key long paths
            all_pairs_shortest = dict(nx.all_pairs_shortest_path_length(G))
            key_paths = []
            
            for source, targets in all_pairs_shortest.items():
                for target, length in targets.items():
                    if length >= diameter - 1 and len(key_paths) < 5:
                        key_paths.append([str(source), str(target), int(length)])
            
        else:
            avg_path_length = 0
            diameter = 0
            key_paths = []
        
        return {
            "average_path_length": float(avg_path_length),
            "diameter": int(diameter),
            "key_paths": key_paths
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@router.get("/analysis/structural-holes")
async def get_structural_holes(
    job_id: str = Query(..., description="Job ID"),
    top: int = Query(10, ge=1, le=50, description="Number of structural holes to return"),
    db: AsyncSession = Depends(get_db)
):
    """Find structural holes (disconnected important node pairs)"""
    try:
        G = await load_graph_data(job_id, db)
        
        if len(G.nodes()) == 0:
            return {"structural_holes": []}
        
        # Find node pairs that are not connected
        structural_holes = []
        
        # Get degree centrality to find important nodes
        degree_centrality = nx.degree_centrality(G)
        important_nodes = sorted(degree_centrality.items(), key=lambda x: x[1], reverse=True)[:20]
        
        # Check pairs of important nodes
        for i, (node1, score1) in enumerate(important_nodes):
            for node2, score2 in important_nodes[i+1:]:
                # Check if they are directly connected
                if not G.has_edge(node1, node2):
                    node1_data = G.nodes[node1]
                    node2_data = G.nodes[node2]
                    
                    # Check if they have different types (more interesting)
                    if node1_data.get('type') != node2_data.get('type'):
                        structural_holes.append({
                            "node1": str(node1),
                            "node2": str(node2),
                            "label1": node1_data.get('label', node1),
                            "label2": node2_data.get('label', node2),
                            "type1": node1_data.get('type', 'unknown'),
                            "type2": node2_data.get('type', 'unknown'),
                            "score": float(score1 + score2)
                        })
        
        # Sort by combined score and return top
        structural_holes.sort(key=lambda x: x['score'], reverse=True)
        
        return {"structural_holes": structural_holes[:top]}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@router.get("/analysis/simulation")
async def run_node_removal_simulation(
    job_id: str = Query(..., description="Job ID"),
    remove: str = Query(..., description="Node ID to remove"),
    target: str = Query(..., description="Target node ID to check impact"),
    db: AsyncSession = Depends(get_db)
):
    """Simulate removing a node and check impact on network"""
    try:
        G = await load_graph_data(job_id, db)
        
        if remove not in G.nodes():
            raise HTTPException(status_code=400, detail="Remove node not found")
        if target not in G.nodes():
            raise HTTPException(status_code=400, detail="Target node not found")
        
        # Get original stats
        original_connections = G.degree(remove)
        
        # Check if there's a path between removed node and target
        try:
            original_paths = len(list(nx.all_shortest_paths(G, remove, target)))
        except nx.NetworkXNoPath:
            original_paths = 0
        
        # Create a copy and remove the node
        G_modified = G.copy()
        G_modified.remove_node(remove)
        
        # Calculate impact
        # Check if target node is now isolated or less connected
        if target in G_modified.nodes():
            new_connections = G_modified.degree(target)
            original_target_connections = G.degree(target)
            
            impact_score = (original_target_connections - new_connections) / max(original_target_connections, 1)
        else:
            impact_score = 1.0  # Complete isolation
        
        removed_node_data = G.nodes[remove]
        target_node_data = G.nodes[target]
        
        return {
            "removed_node": removed_node_data.get('label', remove),
            "target_node": target_node_data.get('label', target),
            "original_connections": int(original_connections),
            "original_paths": int(original_paths),
            "impact_score": float(impact_score),
            "description": f"제거 후 영향도: {impact_score:.2%}"
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(e)}")


@router.get("/analysis/export")
async def export_all_analysis(
    job_id: str = Query(..., description="Job ID"),
    db: AsyncSession = Depends(get_db)
):
    """Export all analysis results"""
    try:
        # Gather all analyses
        key_factors = await get_key_factors(job_id=job_id, top=10, db=db)
        centrality = await get_centrality_analysis(job_id=job_id, db=db)
        communities = await get_community_analysis(job_id=job_id, db=db)
        paths = await get_path_analysis(job_id=job_id, db=db)
        structural_holes = await get_structural_holes(job_id=job_id, top=10, db=db)
        
        import datetime
        return {
            "job_id": job_id,
            "timestamp": datetime.datetime.now().isoformat(),
            "analyses": {
                "key_factors": key_factors,
                "centrality": centrality,
                "communities": communities,
                "paths": paths,
                "structural_holes": structural_holes
            }
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Export failed: {str(e)}")

