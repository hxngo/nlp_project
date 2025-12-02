import { useParams } from 'react-router-dom'
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Spinner,
  Center,
  Button,
  Progress,
  Badge,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  useColorMode,
} from '@chakra-ui/react'
import { useQuery } from '@tanstack/react-query'
import { jobsApi } from '../api/jobs'
import { ArrowLeft, FileText, Loader2 } from 'lucide-react'
import { Link as RouterLink } from 'react-router-dom'
import { useState } from 'react'
import GraphViewer from '../components/GraphViewer'
import ResultSummary from '../components/ResultSummary'
import AnalysisReport from '../components/AnalysisReport'

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [tabIndex, setTabIndex] = useState(0)
  const { colorMode } = useColorMode()

  const { data: job, isLoading } = useQuery({
    queryKey: ['job', id],
    queryFn: () => jobsApi.getJob(id!),
    enabled: !!id,
    staleTime: 0, // 항상 최신 데이터 가져오기
    cacheTime: 0, // 캐시 사용 안 함
    refetchInterval: (data) => {
      // Job이 완료되지 않았으면 1초마다 폴링 (빠른 업데이트)
      if (data && (data.status === 'PENDING' || data.status === 'PROCESSING')) {
        return 1000
      }
      return false
    },
    refetchOnMount: true, // 마운트 시 항상 refetch
    refetchOnWindowFocus: true, // 창 포커스 시 refetch
  })

  const statusInfo: Record<string, { color: string; text: string; description: string }> = {
    PENDING: {
      color: 'gray',
      text: '대기 중',
      description: '작업이 곧 시작됩니다...',
    },
    PROCESSING: {
      color: 'blue',
      text: '처리 중',
      description: 'PDF를 분석하고 데이터를 추출하고 있습니다...',
    },
    COMPLETED: {
      color: 'green',
      text: '완료',
      description: '모든 작업이 완료되었습니다!',
    },
    FAILED: {
      color: 'red',
      text: '실패',
      description: '작업 처리 중 오류가 발생했습니다.',
    },
    CANCELLED: {
      color: 'orange',
      text: '취소됨',
      description: '작업이 취소되었습니다.',
    },
  }

  if (isLoading) {
    return (
      <Center py={20}>
        <VStack spacing={4}>
          <Spinner size="xl" color="brand.500" thickness="4px" />
          <Text color="gray.600">작업 정보를 불러오는 중...</Text>
        </VStack>
      </Center>
    )
  }

  if (!job) {
    return (
      <Center py={20}>
        <VStack>
          <Text>작업을 찾을 수 없습니다</Text>
          <Button as={RouterLink} to="/" leftIcon={<ArrowLeft size={18} />}>
            돌아가기
          </Button>
        </VStack>
      </Center>
    )
  }

  const statusData = statusInfo[job.status] || statusInfo.PENDING
  const isProcessing = job.status === 'PENDING' || job.status === 'PROCESSING'

  return (
    <VStack align="stretch" spacing={6}>
      {/* Header */}
      <HStack>
        <Button
          as={RouterLink}
          to="/"
          leftIcon={<ArrowLeft size={18} />}
          variant="ghost"
        >
          돌아가기
        </Button>
      </HStack>

      <Box>
        <HStack spacing={3} mb={2}>
          <FileText size={32} />
          <VStack align="start" spacing={0}>
            <Heading size="lg">{job.filename}</Heading>
            <Text color="gray.600" fontSize="sm">
              Job ID: {job.job_id.slice(0, 8)}...
            </Text>
          </VStack>
          <Badge colorScheme={statusData.color} fontSize="md" px={3} py={1}>
            {statusData.text}
          </Badge>
        </HStack>
      </Box>

      {/* 진행 중 상태 표시 */}
      {isProcessing && (
        <Alert
          status="info"
          variant="subtle"
          borderRadius="lg"
          flexDirection="column"
          alignItems="center"
          justifyContent="center"
          textAlign="center"
          py={10}
        >
          <Box display="flex" alignItems="center" mb={4}>
            <Loader2 size={48} className="animate-spin" />
          </Box>
          <AlertTitle fontSize="xl" mb={2}>
            {statusData.text}
          </AlertTitle>
          <AlertDescription maxWidth="sm" mb={4}>
            {statusData.description}
          </AlertDescription>
          <Box width="100%" maxW="md">
            <Progress
              value={job.progress}
              colorScheme="blue"
              size="lg"
              borderRadius="full"
              hasStripe
              isAnimated
            />
            <Text mt={2} fontSize="sm" color="gray.600">
              {job.progress}% 완료
            </Text>
          </Box>
        </Alert>
      )}

      {/* 실패 상태 */}
      {job.status === 'FAILED' && (
        <Alert status="error" borderRadius="lg">
          <AlertIcon />
          <Box>
            <AlertTitle>처리 실패</AlertTitle>
            <AlertDescription>{job.error_message || '알 수 없는 오류가 발생했습니다.'}</AlertDescription>
          </Box>
        </Alert>
      )}

      {/* 완료 상태 - 탭 표시 */}
      {job.status === 'COMPLETED' && (
        <Box 
          bg={colorMode === 'light' ? 'white' : 'gray.800'} 
          p={6} 
          borderRadius="lg" 
          shadow="sm"
        >
          <Tabs colorScheme="brand" index={tabIndex} onChange={setTabIndex}>
            <TabList borderColor={colorMode === 'light' ? 'gray.200' : 'gray.600'}>
              <Tab>그래프</Tab>
              <Tab>결과 요약</Tab>
              <Tab>분석 리포트</Tab>
            </TabList>

            <TabPanels>
              <TabPanel>
                <GraphViewer jobId={job.job_id} />
              </TabPanel>
              <TabPanel>
                <ResultSummary jobId={job.job_id} />
              </TabPanel>
              <TabPanel>
                <AnalysisReport jobId={job.job_id} />
              </TabPanel>
            </TabPanels>
          </Tabs>
        </Box>
      )}
    </VStack>
  )
}
