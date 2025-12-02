import {
  Box,
  VStack,
  Text,
  Progress,
  Spinner,
  Keyframes,
  keyframes,
} from '@chakra-ui/react'
import { FileText, Loader2, CheckCircle } from 'lucide-react'

interface ProcessingLoaderProps {
  progress: number
  status: string
}

export default function ProcessingLoader({ progress, status }: ProcessingLoaderProps) {
  const stages = [
    { min: 0, max: 20, icon: FileText, text: 'PDF 다운로드 중...', color: 'blue.500' },
    { min: 20, max: 60, icon: Loader2, text: 'PDF 분석 중...', color: 'purple.500' },
    { min: 60, max: 80, icon: Loader2, text: '데이터 추출 중...', color: 'green.500' },
    { min: 80, max: 95, icon: Loader2, text: '그래프 생성 중...', color: 'orange.500' },
    { min: 95, max: 100, icon: CheckCircle, text: '완료!', color: 'green.600' },
  ]

  const currentStage = stages.find(
    (stage) => progress >= stage.min && progress < stage.max
  ) || stages[0]

  const IconComponent = currentStage.icon

  const spin = keyframes`
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  `

  const pulse = keyframes`
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  `

  // 세부 단계 텍스트
  const getDetailedStep = () => {
    if (progress < 10) return '파일 업로드 확인 중...'
    if (progress < 20) return 'PDF 파일 다운로드 중...'
    if (progress < 30) return 'PDF 파일 검증 중...'
    if (progress < 45) return 'VL 모델 초기화 중...'
    if (progress < 60) return 'VL 모델 분석 중...'
    if (progress < 70) return 'JSON 데이터 생성 중...'
    if (progress < 80) return '텍스트 블록 추출 중...'
    if (progress < 85) return '그래프 노드 생성 중...'
    if (progress < 90) return '그래프 엣지 생성 중...'
    if (progress < 95) return '네트워크 구조 분석 중...'
    if (progress < 100) return '결과 저장 중...'
    return '완료!'
  }

  return (
    <VStack spacing={6} py={10}>
      {/* Animated Icon */}
      <Box
        animation={
          IconComponent === Loader2
            ? `${spin} 1s linear infinite`
            : `${pulse} 2s ease-in-out infinite`
        }
      >
        <IconComponent size={64} color={currentStage.color?.replace('.', '').replace('500', '').replace('600', '') === 'blue' ? '#3B82F6' : currentStage.color?.replace('.', '').replace('500', '').replace('600', '') === 'purple' ? '#8B5CF6' : currentStage.color?.replace('.', '').replace('500', '').replace('600', '') === 'green' ? '#10B981' : currentStage.color?.replace('.', '').replace('500', '').replace('600', '') === 'orange' ? '#F59E0B' : '#3B82F6'} />
      </Box>

      {/* Status Text */}
      <VStack spacing={2}>
        <Text fontSize="2xl" fontWeight="bold" color="gray.700">
          {currentStage.text}
        </Text>
        <Text fontSize="md" color="gray.500">
          {getDetailedStep()}
        </Text>
      </VStack>

      {/* Progress Bar */}
      <Box width="100%" maxW="md">
        <Progress
          value={progress}
          colorScheme="blue"
          size="lg"
          borderRadius="full"
          hasStripe
          isAnimated
        />
        <Text mt={3} textAlign="center" fontSize="sm" fontWeight="medium" color="gray.600">
          {progress}% 완료
        </Text>
      </Box>

      {/* Stage Indicators */}
      <Box width="100%" maxW="md" mt={4}>
        <VStack spacing={2} align="stretch">
          {stages.slice(0, -1).map((stage, idx) => {
            const isActive = progress >= stage.min && progress < stage.max
            const isCompleted = progress >= stage.max
            return (
              <Box
                key={idx}
                display="flex"
                alignItems="center"
                opacity={isActive ? 1 : isCompleted ? 0.7 : 0.3}
                transition="all 0.3s"
              >
                <Box
                  w={3}
                  h={3}
                  borderRadius="full"
                  bg={isCompleted ? 'green.500' : isActive ? 'blue.500' : 'gray.300'}
                  mr={3}
                />
                <Text fontSize="sm" fontWeight={isActive ? 'bold' : 'normal'}>
                  {stage.text}
                </Text>
              </Box>
            )
          })}
        </VStack>
      </Box>
    </VStack>
  )
}

