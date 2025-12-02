import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  VStack,
  HStack,
  Box,
  Text,
  Badge,
  Spinner,
  Center,
  Select,
  Button,
  useToast,
  Divider,
  Grid,
  GridItem,
} from '@chakra-ui/react'
import { useQuery } from '@tanstack/react-query'
import { analysisApi } from '../api/analysis'
import { useState } from 'react'

interface AnalysisPanelProps {
  isOpen: boolean
  onClose: () => void
  jobId: string
  nodes: Array<{ id: string; label: string }>
}

export default function AnalysisPanel({ isOpen, onClose, jobId, nodes }: AnalysisPanelProps) {
  const toast = useToast()
  const [selectedRemoveNode, setSelectedRemoveNode] = useState('')
  const [selectedTargetNode, setSelectedTargetNode] = useState('')
  const [simulationResult, setSimulationResult] = useState<any>(null)

  // Key Factors 탭
  const KeyFactorsTab = () => {
    const { data, isLoading } = useQuery({
      queryKey: ['analysis', 'key-factors', jobId],
      queryFn: () => analysisApi.getKeyFactors(jobId, 10),
      enabled: isOpen,
    })

    if (isLoading) {
      return (
        <Center py={10}>
          <Spinner size="lg" />
        </Center>
      )
    }

    return (
      <VStack align="stretch" spacing={4}>
        <Text color="gray.600">
          가장 중요한 노드들을 중요도 점수 순으로 분석합니다.
        </Text>
        <VStack align="stretch" spacing={2}>
          {data?.key_factors?.map((factor: any, index: number) => (
            <Box
              key={factor.id}
              p={4}
              bg="gray.50"
              borderRadius="md"
              borderLeft="4px solid"
              borderLeftColor="brand.500"
            >
              <HStack justify="space-between" align="start">
                <VStack align="start" spacing={1} flex={1}>
                  <Text fontWeight="bold" fontSize="lg">
                    #{index + 1} {factor.label}
                  </Text>
                  <HStack>
                    <Badge colorScheme="blue">{factor.type}</Badge>
                    <Text fontSize="sm" color="gray.600">
                      연결수: {factor.degree}
                    </Text>
                  </HStack>
                  <Text fontSize="sm" color="gray.600">
                    {factor.reason}
                  </Text>
                </VStack>
                <Text fontSize="2xl" fontWeight="bold" color="brand.500">
                  {factor.importance_score.toFixed(2)}
                </Text>
              </HStack>
            </Box>
          ))}
        </VStack>
      </VStack>
    )
  }

  // Centrality 탭
  const CentralityTab = () => {
    const { data, isLoading } = useQuery({
      queryKey: ['analysis', 'centrality', jobId],
      queryFn: () => analysisApi.getCentrality(jobId),
      enabled: isOpen,
    })

    if (isLoading) {
      return (
        <Center py={10}>
          <Spinner size="lg" />
        </Center>
      )
    }

    const centralityTypes = [
      { key: 'degree', label: 'Degree Centrality', description: '연결 중심성' },
      { key: 'betweenness', label: 'Betweenness Centrality', description: '매개 중심성' },
      { key: 'closeness', label: 'Closeness Centrality', description: '근접 중심성' },
      { key: 'eigenvector', label: 'Eigenvector Centrality', description: '고유벡터 중심성' },
    ]

    return (
      <VStack align="stretch" spacing={6}>
        <Text color="gray.600">노드의 중심성 지표들을 분석합니다.</Text>
        {centralityTypes.map(({ key, label, description }) => {
          const scores = data?.[key] || {}
          const sortedScores = Object.entries(scores)
            .sort(([, a]: any, [, b]: any) => b - a)
            .slice(0, 10)

          return (
            <Box key={key}>
              <Text fontWeight="semibold" mb={2}>
                {label} ({description})
              </Text>
              <VStack align="stretch" spacing={1}>
                {sortedScores.map(([nodeId, score]: any, index: number) => {
                  const node = nodes.find((n) => n.id === nodeId)
                  return (
                    <HStack
                      key={nodeId}
                      p={2}
                      bg="gray.50"
                      borderRadius="md"
                      justify="space-between"
                    >
                      <Text fontSize="sm">
                        #{index + 1} {node?.label || nodeId}
                      </Text>
                      <Text fontSize="sm" fontWeight="semibold">
                        {score.toFixed(4)}
                      </Text>
                    </HStack>
                  )
                })}
              </VStack>
            </Box>
          )
        })}
      </VStack>
    )
  }

  // Communities 탭
  const CommunitiesTab = () => {
    const { data, isLoading } = useQuery({
      queryKey: ['analysis', 'communities', jobId],
      queryFn: () => analysisApi.getCommunities(jobId),
      enabled: isOpen,
    })

    if (isLoading) {
      return (
        <Center py={10}>
          <Spinner size="lg" />
        </Center>
      )
    }

    return (
      <VStack align="stretch" spacing={4}>
        <Text color="gray.600">네트워크 내 커뮤니티 구조를 분석합니다.</Text>
        <Box p={4} bg="blue.50" borderRadius="md">
          <Text fontWeight="bold">
            총 {data?.num_communities || 0}개 커뮤니티 발견
          </Text>
        </Box>
        {Object.entries(data?.community_sizes || {}).map(([commId, size]: any) => {
          const communityNodes = Object.entries(data?.communities || {})
            .filter(([, id]) => id == commId)
            .map(([nodeId]) => {
              const node = nodes.find((n) => n.id === nodeId)
              return node?.label || nodeId
            })

          return (
            <Box key={commId} p={4} bg="gray.50" borderRadius="md">
              <Text fontWeight="semibold" mb={2}>
                커뮤니티 {commId} ({size}개 노드)
              </Text>
              <Text fontSize="sm" color="gray.600">
                {communityNodes.join(', ')}
              </Text>
            </Box>
          )
        })}
      </VStack>
    )
  }

  // Paths 탭
  const PathsTab = () => {
    const { data, isLoading } = useQuery({
      queryKey: ['analysis', 'paths', jobId],
      queryFn: () => analysisApi.getPaths(jobId),
      enabled: isOpen,
    })

    if (isLoading) {
      return (
        <Center py={10}>
          <Spinner size="lg" />
        </Center>
      )
    }

    return (
      <VStack align="stretch" spacing={4}>
        <Text color="gray.600">노드 간의 경로와 연결성을 분석합니다.</Text>
        <Box p={4} bg="gray.50" borderRadius="md">
          <Grid templateColumns="repeat(2, 1fr)" gap={4}>
            <GridItem>
              <Text fontSize="sm" color="gray.600">
                평균 경로 길이
              </Text>
              <Text fontSize="2xl" fontWeight="bold">
                {data?.average_path_length?.toFixed(2) || '-'}
              </Text>
            </GridItem>
            <GridItem>
              <Text fontSize="sm" color="gray.600">
                그래프 지름
              </Text>
              <Text fontSize="2xl" fontWeight="bold">
                {data?.diameter || '-'}
              </Text>
            </GridItem>
          </Grid>
        </Box>
        {data?.key_paths && data.key_paths.length > 0 && (
          <Box>
            <Text fontWeight="semibold" mb={2}>
              주요 긴 경로
            </Text>
            <VStack align="stretch" spacing={1}>
              {data.key_paths.map(([source, target, length]: any, index: number) => {
                const sourceNode = nodes.find((n) => n.id === source)
                const targetNode = nodes.find((n) => n.id === target)
                return (
                  <HStack
                    key={index}
                    p={2}
                    bg="gray.50"
                    borderRadius="md"
                    justify="space-between"
                  >
                    <Text fontSize="sm">
                      {sourceNode?.label || source} → {targetNode?.label || target}
                    </Text>
                    <Badge>{length} 단계</Badge>
                  </HStack>
                )
              })}
            </VStack>
          </Box>
        )}
      </VStack>
    )
  }

  // Structural Holes 탭
  const StructuralHolesTab = () => {
    const { data, isLoading } = useQuery({
      queryKey: ['analysis', 'structural-holes', jobId],
      queryFn: () => analysisApi.getStructuralHoles(jobId, 10),
      enabled: isOpen,
    })

    if (isLoading) {
      return (
        <Center py={10}>
          <Spinner size="lg" />
        </Center>
      )
    }

    return (
      <VStack align="stretch" spacing={4}>
        <Text color="gray.600">
          연결되지 않은 중요한 노드 쌍들 - 새로운 연구 기회를 나타냅니다.
        </Text>
        {data?.structural_holes?.length > 0 ? (
          <VStack align="stretch" spacing={2}>
            {data.structural_holes.map((hole: any, index: number) => (
              <Box
                key={index}
                p={4}
                bg="gray.50"
                borderRadius="md"
                borderLeft="4px solid"
                borderLeftColor="yellow.500"
              >
                <HStack justify="space-between" align="start">
                  <VStack align="start" spacing={1}>
                    <Text fontWeight="bold">
                      {hole.type1} ↔ {hole.type2}
                    </Text>
                    <Text fontSize="sm" color="gray.600">
                      {hole.label1} ↔ {hole.label2}
                    </Text>
                  </VStack>
                  <Badge colorScheme="yellow">기회</Badge>
                </HStack>
              </Box>
            ))}
          </VStack>
        ) : (
          <Box p={4} bg="gray.50" borderRadius="md">
            <Text color="gray.600">구조적 공백이 없습니다.</Text>
          </Box>
        )}
      </VStack>
    )
  }

  // Simulation 탭
  const SimulationTab = () => {
    const handleRunSimulation = async () => {
      if (!selectedRemoveNode || !selectedTargetNode) {
        toast({
          title: '노드를 선택하세요',
          description: '제거할 노드와 대상 노드를 모두 선택해주세요.',
          status: 'warning',
          duration: 3000,
        })
        return
      }

      try {
        const result = await analysisApi.runSimulation(
          jobId,
          selectedRemoveNode,
          selectedTargetNode
        )
        setSimulationResult(result)
        toast({
          title: '시뮬레이션 완료',
          status: 'success',
          duration: 2000,
        })
      } catch (error) {
        toast({
          title: '시뮬레이션 실패',
          description: String(error),
          status: 'error',
          duration: 3000,
        })
      }
    }

    return (
      <VStack align="stretch" spacing={4}>
        <Text color="gray.600">
          특정 노드를 제거했을 때의 영향을 시뮬레이션합니다.
        </Text>
        <Grid templateColumns="repeat(2, 1fr)" gap={4}>
          <GridItem>
            <Text fontSize="sm" fontWeight="medium" mb={2}>
              제거할 노드:
            </Text>
            <Select
              placeholder="노드 선택"
              value={selectedRemoveNode}
              onChange={(e) => setSelectedRemoveNode(e.target.value)}
            >
              {nodes.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.label}
                </option>
              ))}
            </Select>
          </GridItem>
          <GridItem>
            <Text fontSize="sm" fontWeight="medium" mb={2}>
              대상 노드:
            </Text>
            <Select
              placeholder="노드 선택"
              value={selectedTargetNode}
              onChange={(e) => setSelectedTargetNode(e.target.value)}
            >
              {nodes.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.label}
                </option>
              ))}
            </Select>
          </GridItem>
        </Grid>
        <Button colorScheme="brand" onClick={handleRunSimulation}>
          시뮬레이션 실행
        </Button>
        {simulationResult && (
          <Box p={4} bg="gray.50" borderRadius="md">
            <VStack align="stretch" spacing={2}>
              <HStack justify="space-between">
                <Text fontSize="sm">제거된 노드:</Text>
                <Text fontSize="sm" fontWeight="semibold">
                  {simulationResult.removed_node}
                </Text>
              </HStack>
              <HStack justify="space-between">
                <Text fontSize="sm">대상 노드:</Text>
                <Text fontSize="sm" fontWeight="semibold">
                  {simulationResult.target_node}
                </Text>
              </HStack>
              <HStack justify="space-between">
                <Text fontSize="sm">원래 연결 수:</Text>
                <Text fontSize="sm" fontWeight="semibold">
                  {simulationResult.original_connections}
                </Text>
              </HStack>
              <HStack justify="space-between">
                <Text fontSize="sm">영향 점수:</Text>
                <Text fontSize="sm" fontWeight="semibold" color="red.500">
                  {simulationResult.impact_score.toFixed(2)}
                </Text>
              </HStack>
              <HStack justify="space-between">
                <Text fontSize="sm">원래 경로 수:</Text>
                <Text fontSize="sm" fontWeight="semibold">
                  {simulationResult.original_paths || 0}
                </Text>
              </HStack>
            </VStack>
          </Box>
        )}
      </VStack>
    )
  }

  const handleExportAnalysis = async () => {
    try {
      const data = await analysisApi.exportAnalysis(jobId)
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `network_analysis_${jobId}_${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast({
        title: '분석 결과 다운로드 완료',
        status: 'success',
        duration: 2000,
      })
    } catch (error) {
      toast({
        title: '다운로드 실패',
        description: String(error),
        status: 'error',
        duration: 3000,
      })
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="6xl" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent maxH="85vh">
        <ModalHeader>
          <HStack>
            <Text>🔬 고급 네트워크 분석</Text>
          </HStack>
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody pb={6}>
          <VStack align="stretch" spacing={4}>
            <Button
              size="sm"
              colorScheme="gray"
              onClick={handleExportAnalysis}
              alignSelf="flex-end"
            >
              💾 분석 결과 다운로드
            </Button>
            <Tabs colorScheme="brand">
              <TabList overflowX="auto" overflowY="hidden">
                <Tab>🔑 핵심 요인</Tab>
                <Tab>📊 중심성</Tab>
                <Tab>🏘️ 커뮤니티</Tab>
                <Tab>🛤️ 경로</Tab>
                <Tab>🕳️ 구조적 공백</Tab>
                <Tab>🎮 시뮬레이션</Tab>
              </TabList>

              <TabPanels>
                <TabPanel>
                  <KeyFactorsTab />
                </TabPanel>
                <TabPanel>
                  <CentralityTab />
                </TabPanel>
                <TabPanel>
                  <CommunitiesTab />
                </TabPanel>
                <TabPanel>
                  <PathsTab />
                </TabPanel>
                <TabPanel>
                  <StructuralHolesTab />
                </TabPanel>
                <TabPanel>
                  <SimulationTab />
                </TabPanel>
              </TabPanels>
            </Tabs>
          </VStack>
        </ModalBody>
      </ModalContent>
    </Modal>
  )
}

