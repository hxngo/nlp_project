import {
  VStack,
  HStack,
  Box,
  Text,
  Progress,
  Grid,
  GridItem,
  Badge,
  Divider,
  Icon,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Spinner,
  Center,
  useColorMode,
} from '@chakra-ui/react'
import { useQuery } from '@tanstack/react-query'
import { jobsApi } from '../api/jobs'
import {
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Info,
  TrendingUp,
  Database,
  FileCheck,
} from 'lucide-react'

interface AnalysisReportProps {
  jobId: string
}

export default function AnalysisReport({ jobId }: AnalysisReportProps) {
  const { colorMode } = useColorMode()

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
        <Text color="gray.500">분석 리포트를 불러올 수 없습니다.</Text>
      </Center>
    )
  }

  // 분석 데이터 수집
  const analysis = {
    totalBlocks: 0,
    highConfidence: 0,
    mediumConfidence: 0,
    lowConfidence: 0,
    emptyBlocks: 0,
    largeBlocks: 0,
    issues: [] as Array<{
      type: 'error' | 'warning' | 'info'
      message: string
      page?: number
    }>,
  }

  // 페이지별 분석
  results.pages?.forEach((page: any, pageIndex: number) => {
    page.text_blocks?.forEach((block: any) => {
      analysis.totalBlocks++

      const confidence = block.confidence || 0.5

      // 신뢰도 분류
      if (confidence >= 0.8) {
        analysis.highConfidence++
      } else if (confidence >= 0.5) {
        analysis.mediumConfidence++
      } else {
        analysis.lowConfidence++
      }

      // 빈 블록 체크
      if (
        !block.text ||
        (block.text && block.text.trim().length === 0) ||
        (block.type === 'table' && (!block.data || Object.keys(block.data).length === 0))
      ) {
        analysis.emptyBlocks++
        analysis.issues.push({
          type: 'warning',
          message: `페이지 ${page.page_no || pageIndex + 1}: 빈 ${
            block.type || 'text'
          } 블록 발견`,
          page: page.page_no || pageIndex + 1,
        })
      }

      // 큰 블록 체크 (데이터 품질)
      if (block.text && block.text.length > 1000) {
        analysis.largeBlocks++
      }

      // 테이블 검증
      if (block.type === 'table' && block.data) {
        const headers = Object.keys(block.data)
        if (headers.length === 0) {
          analysis.issues.push({
            type: 'error',
            message: `페이지 ${page.page_no || pageIndex + 1}: 헤더가 없는 테이블`,
            page: page.page_no || pageIndex + 1,
          })
        } else if (headers.length > 20) {
          analysis.issues.push({
            type: 'info',
            message: `페이지 ${
              page.page_no || pageIndex + 1
            }: 컬럼이 많은 테이블 (${headers.length}개)`,
            page: page.page_no || pageIndex + 1,
          })
        }

        // 데이터 일관성 체크
        const columnLengths = headers.map(h => 
          Array.isArray(block.data[h]) ? block.data[h].length : 1
        )
        const maxLength = Math.max(...columnLengths)
        const minLength = Math.min(...columnLengths)
        if (maxLength !== minLength) {
          analysis.issues.push({
            type: 'warning',
            message: `페이지 ${
              page.page_no || pageIndex + 1
            }: 테이블 데이터 길이 불일치 (${minLength}-${maxLength})`,
            page: page.page_no || pageIndex + 1,
          })
        }
      }
    })

    // 페이지에 블록이 없는 경우
    if (!page.text_blocks || page.text_blocks.length === 0) {
      analysis.issues.push({
        type: 'warning',
        message: `페이지 ${page.page_no || pageIndex + 1}: 추출된 데이터 없음`,
        page: page.page_no || pageIndex + 1,
      })
    }
  })

  // 데이터 품질 점수 계산 (0-100)
  const qualityScore = Math.round(
    ((analysis.highConfidence + analysis.mediumConfidence * 0.5) / analysis.totalBlocks) * 100
  )

  // 신뢰도 점수
  const confidenceScore = Math.round(
    (analysis.highConfidence / analysis.totalBlocks) * 100
  )

  // 완성도 점수
  const completenessScore = Math.round(
    ((analysis.totalBlocks - analysis.emptyBlocks) / analysis.totalBlocks) * 100
  )

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'green'
    if (score >= 60) return 'yellow'
    return 'red'
  }

  const getScoreIcon = (score: number) => {
    if (score >= 80) return CheckCircle
    if (score >= 60) return AlertTriangle
    return AlertCircle
  }

  return (
    <VStack align="stretch" spacing={6}>
      {/* 종합 점수 */}
      <Grid templateColumns="repeat(auto-fit, minmax(250px, 1fr))" gap={4}>
        <GridItem>
          <Box
            p={5}
            bg={colorMode === 'light' ? 'white' : 'gray.800'}
            borderRadius="lg"
            borderWidth="1px"
            borderColor="gray.200"
            shadow="sm"
          >
            <HStack spacing={3} mb={3}>
              <Icon
                as={getScoreIcon(qualityScore)}
                boxSize={6}
                color={`${getScoreColor(qualityScore)}.500`}
              />
              <Text fontSize="md" fontWeight="semibold">
                데이터 품질
              </Text>
            </HStack>
            <Text fontSize="3xl" fontWeight="bold" color={`${getScoreColor(qualityScore)}.500`}>
              {qualityScore}점
            </Text>
            <Progress
              value={qualityScore}
              colorScheme={getScoreColor(qualityScore)}
              size="sm"
              mt={2}
            />
          </Box>
        </GridItem>

        <GridItem>
          <Box
            p={5}
            bg={colorMode === 'light' ? 'white' : 'gray.800'}
            borderRadius="lg"
            borderWidth="1px"
            borderColor="gray.200"
            shadow="sm"
          >
            <HStack spacing={3} mb={3}>
              <Icon
                as={getScoreIcon(confidenceScore)}
                boxSize={6}
                color={`${getScoreColor(confidenceScore)}.500`}
              />
              <Text fontSize="md" fontWeight="semibold">
                추출 신뢰도
              </Text>
            </HStack>
            <Text fontSize="3xl" fontWeight="bold" color={`${getScoreColor(confidenceScore)}.500`}>
              {confidenceScore}점
            </Text>
            <Progress
              value={confidenceScore}
              colorScheme={getScoreColor(confidenceScore)}
              size="sm"
              mt={2}
            />
          </Box>
        </GridItem>

        <GridItem>
          <Box
            p={5}
            bg={colorMode === 'light' ? 'white' : 'gray.800'}
            borderRadius="lg"
            borderWidth="1px"
            borderColor="gray.200"
            shadow="sm"
          >
            <HStack spacing={3} mb={3}>
              <Icon
                as={getScoreIcon(completenessScore)}
                boxSize={6}
                color={`${getScoreColor(completenessScore)}.500`}
              />
              <Text fontSize="md" fontWeight="semibold">
                데이터 완성도
              </Text>
            </HStack>
            <Text fontSize="3xl" fontWeight="bold" color={`${getScoreColor(completenessScore)}.500`}>
              {completenessScore}점
            </Text>
            <Progress
              value={completenessScore}
              colorScheme={getScoreColor(completenessScore)}
              size="sm"
              mt={2}
            />
          </Box>
        </GridItem>
      </Grid>

      <Divider />

      {/* 신뢰도 분포 */}
      <Box
        p={5}
        bg={colorMode === 'light' ? 'white' : 'gray.800'}
        borderRadius="lg"
        borderWidth="1px"
        borderColor="gray.200"
        shadow="sm"
      >
        <HStack spacing={3} mb={4}>
          <Icon as={TrendingUp} boxSize={5} color="blue.500" />
          <Text fontSize="lg" fontWeight="semibold">
            신뢰도 분포
          </Text>
        </HStack>
        <Grid templateColumns="repeat(3, 1fr)" gap={4}>
          <GridItem>
            <VStack>
              <HStack>
                <Badge colorScheme="green">높음</Badge>
                <Text fontSize="sm" color="gray.600">
                  (≥80%)
                </Text>
              </HStack>
              <Text fontSize="2xl" fontWeight="bold">
                {analysis.highConfidence}
              </Text>
              <Text fontSize="sm" color="gray.500">
                {Math.round((analysis.highConfidence / analysis.totalBlocks) * 100)}%
              </Text>
            </VStack>
          </GridItem>
          <GridItem>
            <VStack>
              <HStack>
                <Badge colorScheme="yellow">중간</Badge>
                <Text fontSize="sm" color="gray.600">
                  (50-80%)
                </Text>
              </HStack>
              <Text fontSize="2xl" fontWeight="bold">
                {analysis.mediumConfidence}
              </Text>
              <Text fontSize="sm" color="gray.500">
                {Math.round((analysis.mediumConfidence / analysis.totalBlocks) * 100)}%
              </Text>
            </VStack>
          </GridItem>
          <GridItem>
            <VStack>
              <HStack>
                <Badge colorScheme="red">낮음</Badge>
                <Text fontSize="sm" color="gray.600">
                  (&lt;50%)
                </Text>
              </HStack>
              <Text fontSize="2xl" fontWeight="bold">
                {analysis.lowConfidence}
              </Text>
              <Text fontSize="sm" color="gray.500">
                {Math.round((analysis.lowConfidence / analysis.totalBlocks) * 100)}%
              </Text>
            </VStack>
          </GridItem>
        </Grid>
      </Box>

      {/* 이슈 및 경고 */}
      {analysis.issues.length > 0 && (
        <Box
          p={5}
          bg={colorMode === 'light' ? 'white' : 'gray.800'}
          borderRadius="lg"
          borderWidth="1px"
          borderColor="gray.200"
          shadow="sm"
        >
          <HStack spacing={3} mb={4}>
            <Icon as={AlertCircle} boxSize={5} color="orange.500" />
            <Text fontSize="lg" fontWeight="semibold">
              이슈 및 경고 ({analysis.issues.length}건)
            </Text>
          </HStack>
          
          <Accordion allowMultiple>
            {/* 오류 */}
            {analysis.issues.filter(i => i.type === 'error').length > 0 && (
              <AccordionItem>
                <AccordionButton>
                  <HStack flex="1" textAlign="left">
                    <Icon as={AlertCircle} color="red.500" />
                    <Text>오류</Text>
                    <Badge colorScheme="red">
                      {analysis.issues.filter(i => i.type === 'error').length}
                    </Badge>
                  </HStack>
                  <AccordionIcon />
                </AccordionButton>
                <AccordionPanel pb={4}>
                  <VStack align="stretch" spacing={2}>
                    {analysis.issues
                      .filter(i => i.type === 'error')
                      .map((issue, index) => (
                        <Alert key={index} status="error" borderRadius="md">
                          <AlertIcon />
                          <Box flex="1">
                            <AlertDescription fontSize="sm">
                              {issue.message}
                            </AlertDescription>
                          </Box>
                        </Alert>
                      ))}
                  </VStack>
                </AccordionPanel>
              </AccordionItem>
            )}

            {/* 경고 */}
            {analysis.issues.filter(i => i.type === 'warning').length > 0 && (
              <AccordionItem>
                <AccordionButton>
                  <HStack flex="1" textAlign="left">
                    <Icon as={AlertTriangle} color="yellow.500" />
                    <Text>경고</Text>
                    <Badge colorScheme="yellow">
                      {analysis.issues.filter(i => i.type === 'warning').length}
                    </Badge>
                  </HStack>
                  <AccordionIcon />
                </AccordionButton>
                <AccordionPanel pb={4}>
                  <VStack align="stretch" spacing={2}>
                    {analysis.issues
                      .filter(i => i.type === 'warning')
                      .slice(0, 20)
                      .map((issue, index) => (
                        <Alert key={index} status="warning" borderRadius="md">
                          <AlertIcon />
                          <Box flex="1">
                            <AlertDescription fontSize="sm">
                              {issue.message}
                            </AlertDescription>
                          </Box>
                        </Alert>
                      ))}
                    {analysis.issues.filter(i => i.type === 'warning').length > 20 && (
                      <Text fontSize="sm" color="gray.500" textAlign="center">
                        ...외 {analysis.issues.filter(i => i.type === 'warning').length - 20}개
                      </Text>
                    )}
                  </VStack>
                </AccordionPanel>
              </AccordionItem>
            )}

            {/* 정보 */}
            {analysis.issues.filter(i => i.type === 'info').length > 0 && (
              <AccordionItem>
                <AccordionButton>
                  <HStack flex="1" textAlign="left">
                    <Icon as={Info} color="blue.500" />
                    <Text>정보</Text>
                    <Badge colorScheme="blue">
                      {analysis.issues.filter(i => i.type === 'info').length}
                    </Badge>
                  </HStack>
                  <AccordionIcon />
                </AccordionButton>
                <AccordionPanel pb={4}>
                  <VStack align="stretch" spacing={2}>
                    {analysis.issues
                      .filter(i => i.type === 'info')
                      .map((issue, index) => (
                        <Alert key={index} status="info" borderRadius="md">
                          <AlertIcon />
                          <Box flex="1">
                            <AlertDescription fontSize="sm">
                              {issue.message}
                            </AlertDescription>
                          </Box>
                        </Alert>
                      ))}
                  </VStack>
                </AccordionPanel>
              </AccordionItem>
            )}
          </Accordion>
        </Box>
      )}

      {/* 데이터 통계 */}
      <Box
        p={5}
        bg={colorMode === 'light' ? 'white' : 'gray.800'}
        borderRadius="lg"
        borderWidth="1px"
        borderColor="gray.200"
        shadow="sm"
      >
        <HStack spacing={3} mb={4}>
          <Icon as={Database} boxSize={5} color="purple.500" />
          <Text fontSize="lg" fontWeight="semibold">
            데이터 통계
          </Text>
        </HStack>
        <Grid templateColumns="repeat(2, 1fr)" gap={4}>
          <GridItem>
            <HStack justify="space-between">
              <Text fontSize="sm" color="gray.600">
                총 블록 수
              </Text>
              <Text fontWeight="semibold">{analysis.totalBlocks}</Text>
            </HStack>
          </GridItem>
          <GridItem>
            <HStack justify="space-between">
              <Text fontSize="sm" color="gray.600">
                빈 블록 수
              </Text>
              <Text fontWeight="semibold" color={analysis.emptyBlocks > 0 ? 'red.500' : 'inherit'}>
                {analysis.emptyBlocks}
              </Text>
            </HStack>
          </GridItem>
          <GridItem>
            <HStack justify="space-between">
              <Text fontSize="sm" color="gray.600">
                대용량 블록
              </Text>
              <Text fontWeight="semibold">{analysis.largeBlocks}</Text>
            </HStack>
          </GridItem>
          <GridItem>
            <HStack justify="space-between">
              <Text fontSize="sm" color="gray.600">
                총 이슈 수
              </Text>
              <Text fontWeight="semibold" color={analysis.issues.length > 0 ? 'orange.500' : 'inherit'}>
                {analysis.issues.length}
              </Text>
            </HStack>
          </GridItem>
        </Grid>
      </Box>

      {/* 권장 사항 */}
      {(qualityScore < 80 || analysis.issues.filter(i => i.type === 'error').length > 0) && (
        <Alert status="info" borderRadius="lg">
          <AlertIcon />
          <Box flex="1">
            <AlertTitle mb={2}>개선 권장 사항</AlertTitle>
            <AlertDescription fontSize="sm">
              {qualityScore < 60 && (
                <>• PDF 파일의 품질을 확인하세요. 스캔 품질이 낮거나 이미지 기반 PDF일 수 있습니다.<br /></>
              )}
              {analysis.issues.filter(i => i.type === 'error').length > 0 && (
                <>• {analysis.issues.filter(i => i.type === 'error').length}개의 오류를 해결하세요.<br /></>
              )}
              {analysis.emptyBlocks > analysis.totalBlocks * 0.3 && (
                <>• 빈 블록이 많습니다. PDF 레이아웃을 확인하세요.<br /></>
              )}
              {analysis.lowConfidence > analysis.totalBlocks * 0.3 && (
                <>• 낮은 신뢰도 블록이 많습니다. 원본 PDF를 재확인하세요.</>
              )}
            </AlertDescription>
          </Box>
        </Alert>
      )}
    </VStack>
  )
}

