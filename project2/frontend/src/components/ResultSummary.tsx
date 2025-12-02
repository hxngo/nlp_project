import {
  VStack,
  HStack,
  Box,
  Text,
  Grid,
  GridItem,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  Badge,
  Divider,
  Icon,
  Spinner,
  Center,
  useColorMode,
  useColorModeValue,
} from '@chakra-ui/react'
import { useQuery } from '@tanstack/react-query'
import { jobsApi } from '../api/jobs'
import { FileText, Table, BarChart3, Clock, FileCheck, Hash } from 'lucide-react'

interface ResultSummaryProps {
  jobId: string
}

export default function ResultSummary({ jobId }: ResultSummaryProps) {
  const { colorMode } = useColorMode()
  const cardBg = useColorModeValue('white', 'gray.800')
  const itemBg = useColorModeValue('gray.50', 'gray.700')
  const borderColor = useColorModeValue('gray.200', 'gray.600')
  const textColor = useColorModeValue('gray.800', 'gray.100')
  const mutedTextColor = useColorModeValue('gray.600', 'gray.400')

  const { data: job, isLoading: jobLoading } = useQuery({
    queryKey: ['job', jobId],
    queryFn: () => jobsApi.getJob(jobId),
  })

  const { data: results, isLoading: resultsLoading } = useQuery({
    queryKey: ['job-results', jobId],
    queryFn: () => jobsApi.getJobResults(jobId),
  })

  if (jobLoading || resultsLoading) {
    return (
      <Center py={10}>
        <Spinner size="lg" />
      </Center>
    )
  }

  if (!results) {
    return (
      <Center py={10}>
        <Text color="gray.500">결과 데이터를 불러올 수 없습니다.</Text>
      </Center>
    )
  }

  // 통계 계산
  const stats = {
    totalPages: results.pages?.length || 0,
    tableCount: 0,
    chartCount: 0,
    textBlockCount: 0,
    keywords: new Map<string, number>(),
  }

  // 페이지별 데이터 집계
  results.pages?.forEach((page: any) => {
    page.text_blocks?.forEach((block: any) => {
      stats.textBlockCount++
      
      if (block.type === 'table') {
        stats.tableCount++
        
        // 테이블 헤더에서 키워드 추출
        if (block.data && typeof block.data === 'object') {
          Object.keys(block.data).forEach(header => {
            if (header && header.trim()) {
              const key = header.trim()
              stats.keywords.set(key, (stats.keywords.get(key) || 0) + 1)
            }
          })
        }
      } else if (block.type === 'chart') {
        stats.chartCount++
      }
      
      // 텍스트에서 주요 키워드 추출 (간단한 방식)
      if (block.text && typeof block.text === 'string') {
        const words = block.text.split(/\s+/)
        words.forEach(word => {
          const cleaned = word.replace(/[^a-zA-Z0-9가-힣-]/g, '')
          if (cleaned.length >= 3) {
            stats.keywords.set(cleaned, (stats.keywords.get(cleaned) || 0) + 1)
          }
        })
      }
    })
  })

  // 상위 10개 키워드
  const topKeywords = Array.from(stats.keywords.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)

  // 처리 시간 계산
  const processingTime = job?.completed_at && job?.created_at
    ? Math.round((new Date(job.completed_at).getTime() - new Date(job.created_at).getTime()) / 1000)
    : 0

  return (
    <VStack align="stretch" spacing={6}>
      {/* 주요 통계 */}
      <Grid templateColumns="repeat(auto-fit, minmax(200px, 1fr))" gap={4}>
        <GridItem>
          <Stat
            px={4}
            py={5}
            bg={cardBg}
            borderRadius="lg"
            borderWidth="1px"
            borderColor={borderColor}
            shadow="sm"
          >
            <HStack>
              <Icon as={FileText} boxSize={6} color="blue.500" />
              <Box>
                <StatLabel fontSize="sm">총 페이지 수</StatLabel>
                <StatNumber fontSize="2xl">{stats.totalPages}</StatNumber>
                <StatHelpText mb={0}>페이지</StatHelpText>
              </Box>
            </HStack>
          </Stat>
        </GridItem>

        <GridItem>
          <Stat
            px={4}
            py={5}
            bg={cardBg}
            borderRadius="lg"
            borderWidth="1px"
            borderColor={borderColor}
            shadow="sm"
          >
            <HStack>
              <Icon as={Table} boxSize={6} color="green.500" />
              <Box>
                <StatLabel fontSize="sm">추출된 테이블</StatLabel>
                <StatNumber fontSize="2xl">{stats.tableCount}</StatNumber>
                <StatHelpText mb={0}>개</StatHelpText>
              </Box>
            </HStack>
          </Stat>
        </GridItem>

        <GridItem>
          <Stat
            px={4}
            py={5}
            bg={cardBg}
            borderRadius="lg"
            borderWidth="1px"
            borderColor={borderColor}
            shadow="sm"
          >
            <HStack>
              <Icon as={BarChart3} boxSize={6} color="purple.500" />
              <Box>
                <StatLabel fontSize="sm">추출된 차트</StatLabel>
                <StatNumber fontSize="2xl">{stats.chartCount}</StatNumber>
                <StatHelpText mb={0}>개</StatHelpText>
              </Box>
            </HStack>
          </Stat>
        </GridItem>

        <GridItem>
          <Stat
            px={4}
            py={5}
            bg={cardBg}
            borderRadius="lg"
            borderWidth="1px"
            borderColor={borderColor}
            shadow="sm"
          >
            <HStack>
              <Icon as={Hash} boxSize={6} color="orange.500" />
              <Box>
                <StatLabel fontSize="sm">텍스트 블록</StatLabel>
                <StatNumber fontSize="2xl">{stats.textBlockCount}</StatNumber>
                <StatHelpText mb={0}>개</StatHelpText>
              </Box>
            </HStack>
          </Stat>
        </GridItem>
      </Grid>

      <Divider />

      {/* 처리 정보 */}
      <Box
        p={5}
        bg={cardBg}
        borderRadius="lg"
        borderWidth="1px"
        borderColor={borderColor}
        shadow="sm"
      >
        <HStack spacing={4} mb={4}>
          <Icon as={FileCheck} boxSize={5} color="blue.500" />
          <Text fontSize="lg" fontWeight="semibold" color={textColor}>
            처리 정보
          </Text>
        </HStack>
        <Grid templateColumns="repeat(2, 1fr)" gap={4}>
          <GridItem>
            <HStack>
              <Icon as={FileText} boxSize={4} color={mutedTextColor} />
              <Box>
                <Text fontSize="sm" color={mutedTextColor}>
                  파일명
                </Text>
                <Text fontWeight="medium" color={textColor}>{job?.filename || 'N/A'}</Text>
              </Box>
            </HStack>
          </GridItem>
          <GridItem>
            <HStack>
              <Icon as={Clock} boxSize={4} color={mutedTextColor} />
              <Box>
                <Text fontSize="sm" color={mutedTextColor}>
                  처리 시간
                </Text>
                <Text fontWeight="medium" color={textColor}>{processingTime}초</Text>
              </Box>
            </HStack>
          </GridItem>
        </Grid>
      </Box>

      {/* 주요 키워드 */}
      {topKeywords.length > 0 && (
        <Box
          p={5}
          bg={cardBg}
          borderRadius="lg"
          borderWidth="1px"
          borderColor={borderColor}
          shadow="sm"
        >
          <Text fontSize="lg" fontWeight="semibold" mb={4} color={textColor}>
            🔑 주요 키워드 (상위 10개)
          </Text>
          <Grid templateColumns="repeat(auto-fill, minmax(150px, 1fr))" gap={2}>
            {topKeywords.map(([keyword, count], index) => (
              <GridItem key={keyword}>
                <HStack
                  p={2}
                  bg={itemBg}
                  borderRadius="md"
                  justify="space-between"
                >
                  <Text fontSize="sm" noOfLines={1} color={textColor}>
                    {index + 1}. {keyword}
                  </Text>
                  <Badge colorScheme="blue">{count}</Badge>
                </HStack>
              </GridItem>
            ))}
          </Grid>
        </Box>
      )}

      {/* 페이지별 요약 */}
      <Box
        p={5}
        bg={cardBg}
        borderRadius="lg"
        borderWidth="1px"
        borderColor={borderColor}
        shadow="sm"
      >
        <Text fontSize="lg" fontWeight="semibold" mb={4} color={textColor}>
          📄 페이지별 요약
        </Text>
        <VStack align="stretch" spacing={2}>
          {results.pages?.slice(0, 10).map((page: any, index: number) => (
            <HStack
              key={page.page_no || index}
              p={3}
              bg={itemBg}
              borderRadius="md"
              justify="space-between"
            >
              <HStack>
                <Badge colorScheme="blue">페이지 {page.page_no || index + 1}</Badge>
                <Text fontSize="sm" color={textColor}>
                  {page.text_blocks?.filter((b: any) => b.type === 'table').length || 0}개 테이블,{' '}
                  {page.text_blocks?.filter((b: any) => b.type === 'chart').length || 0}개 차트
                </Text>
              </HStack>
              <Text fontSize="sm" color={mutedTextColor}>
                {page.text_blocks?.length || 0}개 블록
              </Text>
            </HStack>
          ))}
          {results.pages?.length > 10 && (
            <Text fontSize="sm" color={mutedTextColor} textAlign="center">
              ...외 {results.pages.length - 10}개 페이지
            </Text>
          )}
        </VStack>
      </Box>
    </VStack>
  )
}

