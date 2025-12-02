import { useEffect, useRef, useState } from 'react'
import {
  Box,
  VStack,
  Button,
  HStack,
  useToast,
  Spinner,
  Center,
  Text,
  IconButton,
  Tooltip,
  useDisclosure,
  useColorMode,
  Badge,
  Wrap,
  WrapItem,
} from '@chakra-ui/react'
import { useQuery } from '@tanstack/react-query'
import { jobsApi } from '../api/jobs'
import { graphApi } from '../api/graph'
import * as d3 from 'd3'
import { Download, ZoomIn, ZoomOut, Maximize2, RotateCcw, BarChart3 } from 'lucide-react'
import AnalysisPanel from './AnalysisPanel'

interface GraphViewerProps {
  jobId: string
}

export default function GraphViewer({ jobId }: GraphViewerProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const simulationRef = useRef<any>(null)
  const zoomBehaviorRef = useRef<any>(null)
  const [zoomLevel, setZoomLevel] = useState(1)
  const toast = useToast()
  const { colorMode } = useColorMode()
  const { isOpen: isAnalysisPanelOpen, onOpen: onAnalysisPanelOpen, onClose: onAnalysisPanelClose } = useDisclosure()

  // Node type legend data
  const nodeLegend = [
    { type: 'text', color: '#6366f1', label: '텍스트' },
    { type: 'header', color: '#8b5cf6', label: '테이블 헤더' },
    { type: 'data', color: '#0d9488', label: '데이터' },
    { type: 'entity', color: '#f59e0b', label: '엔티티' },
    { type: 'unknown', color: '#64748b', label: '기타' },
  ]

  const { data: results, isLoading: resultsLoading } = useQuery({
    queryKey: ['job-results', jobId],
    queryFn: () => jobsApi.getJobResults(jobId),
  })

  // Use query instead of mutation for graph data
  const { data: graphData, isLoading: graphLoading, error: graphError } = useQuery({
    queryKey: ['graph-data', jobId],
    queryFn: async () => {
      console.log('🔍 Fetching graph data for results:', results)
      if (!results) {
        console.warn('⚠️ No results available yet')
        return null
      }
      const data = await graphApi.generateGraph(results)
      console.log('✅ Graph data received:', data)
      return data
    },
    enabled: !!results, // Only fetch when results are available
    staleTime: Infinity, // Graph data doesn't change
  })

  // Render graph when data is available
  useEffect(() => {
    if (graphData && graphData.nodes && graphData.nodes.length > 0) {
      console.log('📊 Rendering graph with', graphData.nodes.length, 'nodes')
      renderGraph(graphData)
    }

    // Cleanup on unmount
    return () => {
      if (simulationRef.current) {
        simulationRef.current.stop()
      }
      // Remove tooltip if exists
      d3.selectAll('.graph-tooltip').remove()
    }
  }, [graphData])

  const renderGraph = (graphData: any) => {
    console.log('📊 renderGraph called with:', graphData)
    
    if (!svgRef.current) {
      console.error('❌ SVG ref is null!')
      return
    }

    if (!graphData || !graphData.nodes || !graphData.links) {
      console.error('❌ Invalid graph data:', graphData)
      return
    }

    const svg = d3.select(svgRef.current)
    const width = svgRef.current.clientWidth
    const height = svgRef.current.clientHeight
    
    console.log('✅ Creating D3 force graph with', graphData.nodes.length, 'nodes and', graphData.links.length, 'links')
    console.log('📐 Canvas size:', width, 'x', height)

    // Clear existing content
    svg.selectAll('*').remove()

    // Create zoom behavior
    const g = svg.append('g')
    const zoom = d3.zoom()
      .scaleExtent([0.1, 6])
      .on('zoom', (event) => {
        g.attr('transform', event.transform)
        setZoomLevel(parseFloat(event.transform.k.toFixed(2)))
      })
    
    svg.call(zoom as any)
    zoomBehaviorRef.current = zoom

    // Color scale for node types
    const colorScale = d3.scaleOrdinal()
      .domain(['text', 'header', 'data', 'entity', 'unknown'])
      .range(['#6366f1', '#8b5cf6', '#0d9488', '#f59e0b', '#64748b'])

    // Create links and nodes copies
    const links = graphData.links.map((d: any) => ({ ...d }))
    const nodes = graphData.nodes.map((d: any) => ({ ...d }))

    // Optimize for large graphs
    const nodeCount = nodes.length
    const isLargeGraph = nodeCount > 100
    
    const velocityDecay = isLargeGraph ? 0.6 : 0.5
    const alphaDecay = isLargeGraph ? 0.03 : 0.02
    const chargeStrength = isLargeGraph ? -400 : -500
    const linkDistance = isLargeGraph ? 120 : 150
    const collisionRadius = isLargeGraph ? 20 : 25

    // Create force simulation
    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links)
        .id((d: any) => d.id)
        .distance(linkDistance)
        .strength(0.3))
      .force('charge', d3.forceManyBody().strength(chargeStrength).distanceMax(400))
      .force('center', d3.forceCenter(width / 2, height / 2).strength(0.03))
      .force('collision', d3.forceCollide()
        .radius((d: any) => Math.sqrt((d.properties?.size || 50)) * 0.8 + collisionRadius)
        .strength(0.9))
      .force('x', d3.forceX(width / 2).strength(0.01))
      .force('y', d3.forceY(height / 2).strength(0.01))
      .velocityDecay(velocityDecay)
      .alphaDecay(alphaDecay)
      .alphaMin(0.001)

    simulationRef.current = simulation

    // Create arrow markers for links
    svg.append('defs').selectAll('marker')
      .data(['end'])
      .join('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 20)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#cbd5e1')

    // Create links (edges)
    const link = g.append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', '#cbd5e1')
      .attr('stroke-opacity', 0.4)
      .attr('stroke-width', (d: any) => Math.sqrt(d.weight || 1) * 2)
      .attr('marker-end', 'url(#arrowhead)')

    // Create node groups
    const node = g.append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .style('cursor', 'pointer')
      .call(d3.drag()
        .on('start', (event, d: any) => {
          if (!event.active) simulation.alphaTarget(0.1).restart()
          d.fx = d.x
          d.fy = d.y
        })
        .on('drag', (event, d: any) => {
          d.fx = event.x
          d.fy = event.y
        })
        .on('end', (event, d: any) => {
          if (!event.active) simulation.alphaTarget(0)
          d.fx = null
          d.fy = null
        }) as any)

    // Add circles for nodes
    node.append('circle')
      .attr('r', (d: any) => Math.sqrt((d.properties?.size || 50)) * 0.8 + 10)
      .attr('fill', (d: any) => colorScale(d.type) as string)
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2.5)
      .style('filter', 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3))')
      .on('mouseover', function(event, d: any) {
        d3.select(this)
          .transition()
          .duration(200)
          .attr('r', Math.sqrt((d.properties?.size || 50)) * 0.8 + 15)
          .attr('stroke-width', 3)
      })
      .on('mouseout', function(event, d: any) {
        d3.select(this)
          .transition()
          .duration(200)
          .attr('r', Math.sqrt((d.properties?.size || 50)) * 0.8 + 10)
          .attr('stroke-width', 2.5)
      })

    // Add labels
    node.append('text')
      .attr('dy', (d: any) => Math.sqrt((d.properties?.size || 50)) * 0.8 + 25)
      .attr('text-anchor', 'middle')
      .attr('fill', '#64748b')
      .attr('font-size', '11px')
      .attr('font-weight', '500')
      .style('pointer-events', 'none')
      .style('user-select', 'none')
      .text((d: any) => {
        const label = d.label || ''
        return label.length > 15 ? label.substring(0, 15) + '...' : label
      })

    // Tooltip
    const tooltip = d3.select('body').append('div')
      .attr('class', 'graph-tooltip')
      .style('position', 'absolute')
      .style('visibility', 'hidden')
      .style('background', 'rgba(0, 0, 0, 0.9)')
      .style('color', '#fff')
      .style('padding', '8px 12px')
      .style('border-radius', '6px')
      .style('font-size', '12px')
      .style('pointer-events', 'none')
      .style('z-index', '1000')
      .style('box-shadow', '0 2px 8px rgba(0, 0, 0, 0.3)')

    node.on('mouseover', (event, d: any) => {
      tooltip
        .style('visibility', 'visible')
        .html(`
          <div style="font-weight: 600; margin-bottom: 4px;">${d.label}</div>
          <div style="font-size: 10px; color: #94a3b8;">Type: ${d.type}</div>
          ${d.properties?.confidence ? `<div style="font-size: 10px; color: #94a3b8;">Confidence: ${d.properties.confidence}</div>` : ''}
        `)
    })
    .on('mousemove', (event) => {
      tooltip
        .style('top', (event.pageY - 10) + 'px')
        .style('left', (event.pageX + 10) + 'px')
    })
    .on('mouseout', () => {
      tooltip.style('visibility', 'hidden')
    })

    // Update positions on each tick
    simulation.on('tick', () => {
      link
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y)

      node.attr('transform', (d: any) => `translate(${d.x},${d.y})`)
    })

    // Initial zoom to fit
    setTimeout(() => {
      fitToScreen()
    }, 1000)

    console.log('✅ D3 force graph created successfully')
  }

  const handleZoomIn = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      const svg = d3.select(svgRef.current)
      svg.transition().duration(300).call(zoomBehaviorRef.current.scaleBy as any, 1.3)
    }
  }

  const handleZoomOut = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      const svg = d3.select(svgRef.current)
      svg.transition().duration(300).call(zoomBehaviorRef.current.scaleBy as any, 0.7)
    }
  }

  const fitToScreen = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return
    
    const svg = d3.select(svgRef.current)
    const g = svg.select('g')
    const bounds = g.node() as any
    
    if (bounds) {
      const bbox = bounds.getBBox()
      const fullWidth = svgRef.current.clientWidth
      const fullHeight = svgRef.current.clientHeight
      const width = bbox.width
      const height = bbox.height
      const midX = bbox.x + width / 2
      const midY = bbox.y + height / 2
      
      if (width === 0 || height === 0) return
      
      const scale = 0.8 / Math.max(width / fullWidth, height / fullHeight)
      const translate = [fullWidth / 2 - scale * midX, fullHeight / 2 - scale * midY]
      
      svg.transition().duration(750).call(
        zoomBehaviorRef.current.transform as any,
        d3.zoomIdentity.translate(translate[0], translate[1]).scale(scale)
      )
    }
  }

  const handleReset = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      const svg = d3.select(svgRef.current)
      svg.transition().duration(750).call(
        zoomBehaviorRef.current.transform as any,
        d3.zoomIdentity
      )
    }
  }

  const handleDownload = () => {
    if (!svgRef.current) return

    const svgElement = svgRef.current
    const svgData = new XMLSerializer().serializeToString(svgElement)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    canvas.width = svgElement.clientWidth * 2
    canvas.height = svgElement.clientHeight * 2

    img.onload = () => {
      if (ctx) {
        ctx.fillStyle = '#f9fafb'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = `graph-${jobId}.png`
            link.click()
            URL.revokeObjectURL(url)

            toast({
              title: '그래프 다운로드됨',
              status: 'success',
              duration: 2000,
            })
          }
        })
      }
    }

    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)))
  }

  // Handle loading state
  if (resultsLoading || graphLoading) {
    console.log('⏳ Loading... resultsLoading:', resultsLoading, 'graphLoading:', graphLoading)
    return (
      <Center py={20}>
        <VStack spacing={4}>
          <Spinner size="xl" color="brand.500" thickness="4px" />
          <VStack spacing={2}>
            <Text fontSize="lg" fontWeight="bold">그래프를 생성하는 중...</Text>
            <Text fontSize="sm" color="gray.600">추출된 데이터를 분석하고 있습니다</Text>
          </VStack>
        </VStack>
      </Center>
    )
  }

  // Handle error state
  if (graphError) {
    console.error('❌ Graph error:', graphError)
    return (
      <Center py={20}>
        <VStack spacing={4}>
          <Text color="red.500" fontSize="lg">그래프 생성 중 오류 발생</Text>
          <Text color="gray.600">{String(graphError)}</Text>
        </VStack>
      </Center>
    )
  }

  // Handle empty data
  if (!graphData || !graphData.nodes || graphData.nodes.length === 0) {
    console.warn('⚠️ No graph data or empty nodes')
    return (
      <Center py={20}>
        <VStack spacing={4}>
          <Text color="gray.500" fontSize="lg">표시할 그래프 데이터가 없습니다</Text>
          <Text color="gray.400" fontSize="sm">PDF 처리가 완료되면 그래프가 표시됩니다</Text>
        </VStack>
      </Center>
    )
  }

  console.log('✅ Rendering graph container')
  return (
    <VStack align="stretch" spacing={4}>
      <HStack justify="space-between">
        <HStack spacing={2}>
          <Tooltip label="확대">
            <IconButton
              aria-label="Zoom in"
              icon={<ZoomIn size={18} />}
              size="sm"
              onClick={handleZoomIn}
            />
          </Tooltip>
          <Tooltip label="축소">
            <IconButton
              aria-label="Zoom out"
              icon={<ZoomOut size={18} />}
              size="sm"
              onClick={handleZoomOut}
            />
          </Tooltip>
          <Tooltip label="화면 맞춤">
            <IconButton
              aria-label="Fit to screen"
              icon={<Maximize2 size={18} />}
              size="sm"
              onClick={fitToScreen}
            />
          </Tooltip>
          <Tooltip label="초기화">
            <IconButton
              aria-label="Reset"
              icon={<RotateCcw size={18} />}
              size="sm"
              onClick={handleReset}
            />
          </Tooltip>
          <Text fontSize="sm" color="gray.600" ml={2}>
            Zoom: {(zoomLevel * 100).toFixed(0)}%
          </Text>
        </HStack>
        <HStack>
          <Button
            leftIcon={<BarChart3 size={18} />}
            onClick={onAnalysisPanelOpen}
            size="sm"
            colorScheme="purple"
          >
            고급 분석
          </Button>
          <Button
            leftIcon={<Download size={18} />}
            onClick={handleDownload}
            size="sm"
            colorScheme="blue"
          >
            PNG 다운로드
          </Button>
        </HStack>
      </HStack>

      {/* Node Type Legend */}
      <Box 
        p={3} 
        bg={colorMode === 'light' ? 'gray.50' : 'gray.700'} 
        borderRadius="md" 
        borderWidth="1px"
        borderColor={colorMode === 'light' ? 'gray.200' : 'gray.600'}
      >
        <HStack spacing={1} flexWrap="wrap">
          <Text fontSize="sm" fontWeight="semibold" mr={2} color={colorMode === 'light' ? 'gray.700' : 'gray.200'}>
            노드 타입:
          </Text>
          <Wrap spacing={2}>
            {nodeLegend.map((item) => (
              <WrapItem key={item.type}>
                <HStack spacing={1.5}>
                  <Box
                    w={3}
                    h={3}
                    borderRadius="full"
                    bg={item.color}
                  />
                  <Text fontSize="sm" color={colorMode === 'light' ? 'gray.600' : 'gray.300'}>
                    {item.label}
                  </Text>
                </HStack>
              </WrapItem>
            ))}
          </Wrap>
        </HStack>
      </Box>

      <Box
        as="svg"
        ref={svgRef}
        width="100%"
        height="600px"
        bg={colorMode === 'light' ? 'white' : 'gray.800'}
        borderRadius="md"
        borderWidth="1px"
        borderColor={colorMode === 'light' ? 'gray.200' : 'gray.600'}
        overflow="hidden"
      />

      <HStack justify="space-between" fontSize="sm" color="gray.500">
        <Text>노드: {graphData?.nodes?.length || 0}개</Text>
        <Text>엣지: {graphData?.links?.length || 0}개</Text>
        <Text>💡 팁: 노드를 드래그하여 이동할 수 있습니다</Text>
      </HStack>

      {/* Analysis Panel Modal */}
      {graphData && (
        <AnalysisPanel
          isOpen={isAnalysisPanelOpen}
          onClose={onAnalysisPanelClose}
          jobId={jobId}
          nodes={graphData.nodes.map((n: any) => ({ id: n.id, label: n.label }))}
        />
      )}
    </VStack>
  )
}
