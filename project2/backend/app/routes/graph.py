"""Graph generation routes."""
from fastapi import APIRouter, HTTPException
from app.schemas import GraphResponse
from typing import Dict, Any, List
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


class NetworkGraphGenerator:
    """네트워크 그래프 생성기 (appjsonify 방식 적용)"""
    
    def __init__(self):
        self.node_counter = 0
        self.edge_counter = 0
    
    def generate_node_id(self, prefix: str = "node") -> str:
        """고유한 노드 ID 생성"""
        self.node_counter += 1
        return f"{prefix}_{self.node_counter:04d}"
    
    def generate_edge_id(self, prefix: str = "edge") -> str:
        """고유한 엣지 ID 생성"""
        self.edge_counter += 1
        return f"{prefix}_{self.edge_counter:04d}"
    
    def extract_table_network(self, table_data: Dict[str, Any], page_no: int) -> tuple[List[Dict], List[Dict]]:
        """테이블 데이터에서 네트워크 구조 추출"""
        nodes = []
        edges = []
        
        # 테이블 데이터 파싱
        data = table_data.get("data", {})
        
        if not isinstance(data, dict) or not data:
            logger.warning(f"Empty or invalid table data on page {page_no}")
            return nodes, edges
        
        logger.info(f"📊 Table data keys: {list(data.keys())[:5]}")
        
        # Format 1: Row-oriented with headers/rows
        if "headers" in data and "rows" in data:
            headers = data["headers"]
            rows = data["rows"]
        
        # Format 2: Column-oriented (most common from Qwen)
        elif all(isinstance(v, list) for v in data.values()):
            # Convert column-oriented to row-oriented
            headers = list(data.keys())
            # Transpose columns to rows
            num_rows = max(len(v) for v in data.values() if isinstance(v, list))
            rows = []
            for i in range(num_rows):
                row = [data[col][i] if i < len(data[col]) else "" for col in headers]
                rows.append(row)
        
        # Format 3: Single object (treat as single row)
        else:
            headers = list(data.keys())
            rows = [list(data.values())]
        
        # 헤더 노드 생성
        header_nodes = []
        
        for i, header in enumerate(headers):
            if header and str(header).strip():
                node_id = self.generate_node_id("header")
                header_nodes.append(node_id)
                nodes.append({
                    "id": node_id,
                    "label": str(header).strip()[:30],
                    "type": "header",
                    "properties": {
                        "size": 80,
                        "confidence": "high",
                        "page": page_no,
                        "column": i
                    }
                })
        
        # 행 데이터 노드 생성 및 연결
        # rows는 위에서 이미 설정됨
        
        for row_idx, row in enumerate(rows[:10]):  # 최대 10개 행
            row_nodes = []
            
            for col_idx, cell_value in enumerate(row):
                if cell_value and str(cell_value).strip():
                    # 셀 값 노드 생성
                    cell_node_id = self.generate_node_id("cell")
                    row_nodes.append(cell_node_id)
                    
                    nodes.append({
                        "id": cell_node_id,
                        "label": str(cell_value).strip()[:30],
                        "type": "data",
                        "properties": {
                            "size": 60,
                            "confidence": "medium",
                            "page": page_no,
                            "row": row_idx,
                            "column": col_idx
                        }
                    })
                    
                    # 해당 열의 헤더와 연결
                    if col_idx < len(header_nodes):
                        edges.append({
                            "source": header_nodes[col_idx],
                            "target": cell_node_id,
                            "label": "header_data",
                            "weight": 1.0
                        })
            
            # 같은 행의 셀들 간 연결 (시퀀스 관계)
            for i in range(len(row_nodes) - 1):
                edges.append({
                    "source": row_nodes[i],
                    "target": row_nodes[i + 1],
                    "label": "row_sequence",
                    "weight": 0.5
                })
        
        return nodes, edges
    
    def extract_chart_network(self, chart_data: Dict[str, Any], page_no: int) -> tuple[List[Dict], List[Dict]]:
        """차트 데이터에서 네트워크 구조 추출"""
        nodes = []
        edges = []
        
        data = chart_data.get("data", {})
        
        # 데이터가 비어있으면 텍스트에서 정보 추출 시도
        if not data or not isinstance(data, dict):
            logger.info(f"📈 Empty chart data on page {page_no}, creating simple node from caption")
            caption = chart_data.get("text", "")
            if caption:
                node_id = self.generate_node_id("chart")
                nodes.append({
                    "id": node_id,
                    "label": caption[:50],
                    "type": "chart",
                    "properties": {
                        "size": 90,
                        "confidence": "medium",
                        "page": page_no
                    }
                })
            return nodes, edges
        
        logger.info(f"📈 Chart data keys: {list(data.keys())[:5]}")
        
        # Bar/Line Chart 처리
        if "x_values" in data or "x_labels" in data:
            x_labels = data.get("x_labels", data.get("x_values", []))
            y_values = data.get("y_values", [])
            
            for i, (label, value) in enumerate(zip(x_labels[:8], y_values[:8])):  # 최대 8개
                # 라벨 노드
                label_node_id = self.generate_node_id("x_label")
                nodes.append({
                    "id": label_node_id,
                    "label": str(label)[:20],
                    "type": "category",
                    "properties": {
                        "size": 70,
                        "confidence": "high",
                        "page": page_no,
                        "position": i
                    }
                })
                
                # 값 노드
                value_node_id = self.generate_node_id("y_value")
                nodes.append({
                    "id": value_node_id,
                    "label": str(value),
                    "type": "number",
                    "properties": {
                        "size": 80,
                        "confidence": "high",
                        "page": page_no,
                        "value": float(value) if isinstance(value, (int, float)) else 0
                    }
                })
                
                # 라벨과 값 연결
                edges.append({
                    "source": label_node_id,
                    "target": value_node_id,
                    "label": "category_value",
                    "weight": 1.0
                })
        
        # Pie Chart 처리
        elif "proportions" in data or "labels" in data:
            proportions = data.get("proportions", [])
            labels = data.get("labels", [])
            
            # 중심 노드 생성
            center_node_id = self.generate_node_id("pie_center")
            nodes.append({
                "id": center_node_id,
                "label": "Chart Center",
                "type": "pie_center",
                "properties": {
                    "size": 100,
                    "confidence": "high",
                    "page": page_no
                }
            })
            
            for i, (proportion, label) in enumerate(zip(proportions[:8], labels[:8])):
                # 섹션 노드
                section_node_id = self.generate_node_id("pie_section")
                nodes.append({
                    "id": section_node_id,
                    "label": str(label)[:20] if label else f"Section {i+1}",
                    "type": "pie_section",
                    "properties": {
                        "size": int(proportion * 100) if isinstance(proportion, (int, float)) else 50,
                        "confidence": "high",
                        "page": page_no,
                        "proportion": proportion
                    }
                })
                
                # 중심과 섹션 연결
                edges.append({
                    "source": center_node_id,
                    "target": section_node_id,
                    "label": "pie_relation",
                    "weight": proportion if isinstance(proportion, (int, float)) else 0.1
                })
        
        # Generic data 처리 (키-값 기반 구조화되지 않은 데이터)
        else:
            # 차트 타입 노드 또는 캡션 노드
            caption = chart_data.get("text", "Chart")
            type_node_id = self.generate_node_id("chart_type")
            nodes.append({
                "id": type_node_id,
                "label": caption[:40] if len(caption) > 40 else caption,
                "type": "chart_type",
                "properties": {
                    "size": 90,
                    "confidence": "medium",
                    "page": page_no
                }
            })
            
            # 데이터 노드 생성 (리스트 형태로 변환 가능한 경우)
            created_nodes = 0
            for key, value in data.items():
                if created_nodes >= 10:  # 최대 10개
                    break
                
                # 리스트 값인 경우 각 항목을 노드로
                if isinstance(value, list):
                    for item in value[:5]:  # 각 리스트당 최대 5개
                        if item and str(item).strip():
                            data_node_id = self.generate_node_id("data")
                            nodes.append({
                                "id": data_node_id,
                                "label": str(item)[:30],
                                "type": "data",
                                "properties": {
                                    "size": 60,
                                    "confidence": "medium",
                                    "page": page_no,
                                    "category": key
                                }
                            })
                            
                            edges.append({
                                "source": type_node_id,
                                "target": data_node_id,
                                "label": key[:20],
                                "weight": 0.6
                            })
                            created_nodes += 1
                
                # 단순 값인 경우
                elif value and str(value).strip():
                    data_node_id = self.generate_node_id("data")
                    nodes.append({
                        "id": data_node_id,
                        "label": str(value)[:30],
                        "type": "data",
                        "properties": {
                            "size": 60,
                            "confidence": "medium",
                            "page": page_no,
                            "key": key
                        }
                    })
                    
                    edges.append({
                        "source": type_node_id,
                        "target": data_node_id,
                        "label": key[:20],
                        "weight": 0.5
                    })
                    created_nodes += 1
        
        return nodes, edges


@router.post("/graph", response_model=GraphResponse)
async def generate_graph(data: Dict[str, Any]):
    """Generate graph from extracted JSON data."""
    try:
        logger.info(f"Generating graph from data with {len(data.get('pages', []))} pages")
        
        generator = NetworkGraphGenerator()
        all_nodes = []
        all_links = []
        
        # Extract from pages
        if "pages" in data:
            for page in data["pages"]:
                if "text_blocks" in page:
                    page_no = page.get("page_no", 1)
                    
                    for block in page["text_blocks"]:
                        block_type = block.get("type", "text")
                        
                        if block_type == "table":
                            # 테이블 처리
                            logger.info(f"Processing table on page {page_no}")
                            nodes, edges = generator.extract_table_network(block, page_no)
                            all_nodes.extend(nodes)
                            all_links.extend(edges)
                        
                        elif block_type == "chart":
                            # 차트 처리
                            logger.info(f"Processing chart on page {page_no}")
                            nodes, edges = generator.extract_chart_network(block, page_no)
                            all_nodes.extend(nodes)
                            all_links.extend(edges)
                        
                        else:
                            # 일반 텍스트 처리
                            node_id = generator.generate_node_id("text")
                            all_nodes.append({
                                "id": node_id,
                                "label": block.get("text", "")[:50],
                                "type": "text",
                                "properties": {
                                    "size": 50,
                                    "confidence": block.get("confidence", 0.5),
                                    "page": page_no
                                }
                            })
        
        # If no nodes generated, create sample nodes
        if len(all_nodes) == 0:
            logger.warning("No structured data found, creating sample nodes")
            all_nodes = [
                {"id": "node1", "label": "PDF 문서", "type": "document", "properties": {"size": 80}},
                {"id": "node2", "label": "텍스트 추출", "type": "process", "properties": {"size": 60}},
                {"id": "node3", "label": "데이터 분석", "type": "analysis", "properties": {"size": 60}},
            ]
            all_links = [
                {"source": "node1", "target": "node2", "label": "처리", "weight": 1.0},
                {"source": "node2", "target": "node3", "label": "분석", "weight": 1.0},
            ]
        
        logger.info(f"Generated {len(all_nodes)} nodes and {len(all_links)} links")
        logger.info(f"Node types: {set(n['type'] for n in all_nodes)}")
        logger.info(f"Edge types: {set(e['label'] for e in all_links)}")
        
        return {
            "nodes": all_nodes,
            "links": all_links,
            "meta": {
                "node_count": len(all_nodes),
                "link_count": len(all_links),
                "node_types": list(set(n['type'] for n in all_nodes)),
                "edge_types": list(set(e['label'] for e in all_links))
            }
        }
    except Exception as e:
        logger.error(f"Error generating graph: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

