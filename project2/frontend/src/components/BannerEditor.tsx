import { useState, useEffect } from 'react'
import {
  Box,
  VStack,
  HStack,
  Text,
  Input,
  Textarea,
  Select,
  Button,
  useToast,
  Spinner,
  Center,
} from '@chakra-ui/react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { jobsApi } from '../api/jobs'
import { bannerApi } from '../api/banner'
import { Download } from 'lucide-react'

interface BannerEditorProps {
  jobId: string
  onNavigateToGraph?: () => void
}

export default function BannerEditor({ jobId, onNavigateToGraph }: BannerEditorProps) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [cta, setCta] = useState('')
  const [style, setStyle] = useState('default')
  const toast = useToast()

  const { data: results, isLoading } = useQuery({
    queryKey: ['job-results', jobId],
    queryFn: () => jobsApi.getJobResults(jobId),
  })

  const generateBannerMutation = useMutation({
    mutationFn: (text: string) => bannerApi.generateBanner(text, style),
    onSuccess: (data) => {
      setTitle(data.title)
      setBody(data.body)
      setCta(data.cta || '')
    },
    onError: () => {
      toast({
        title: '배너 생성 실패',
        status: 'error',
        duration: 3000,
      })
    },
  })

  useEffect(() => {
    if (results && !generateBannerMutation.data) {
      // Send full results as JSON string (don't slice to avoid JSON parsing errors)
      const text = JSON.stringify(results)
      generateBannerMutation.mutate(text)
    }
  }, [results])

  const handleDownload = () => {
    const bannerData = { title, body, cta, style }
    const blob = new Blob([JSON.stringify(bannerData, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `banner-${jobId}.json`
    link.click()
    URL.revokeObjectURL(url)

    toast({
      title: '배너 데이터 다운로드됨',
      status: 'success',
      duration: 2000,
    })
  }

  if (isLoading || generateBannerMutation.isPending) {
    return (
      <Center py={20}>
        <VStack spacing={4}>
          <Spinner size="xl" color="brand.500" thickness="4px" />
          <VStack spacing={2}>
            <Text fontSize="lg" fontWeight="bold">배너를 생성하는 중...</Text>
            <Text fontSize="sm" color="gray.600">콘텐츠를 자동으로 생성하고 있습니다</Text>
          </VStack>
        </VStack>
      </Center>
    )
  }

  return (
    <VStack align="stretch" spacing={6}>
      <HStack justify="space-between">
        <Select value={style} onChange={(e) => setStyle(e.target.value)} maxW="200px">
          <option value="default">기본</option>
          <option value="dark">다크</option>
          <option value="nature">자연</option>
        </Select>
        <Button leftIcon={<Download size={18} />} onClick={handleDownload} size="sm">
          JSON 다운로드
        </Button>
      </HStack>

      {/* Editor */}
      <VStack align="stretch" spacing={4}>
        <Box>
          <Text fontWeight="medium" mb={2}>
            제목
          </Text>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </Box>

        <Box>
          <Text fontWeight="medium" mb={2}>
            본문
          </Text>
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={6}
          />
        </Box>

        <Box>
          <Text fontWeight="medium" mb={2}>
            CTA (Call to Action)
          </Text>
          <Input value={cta} onChange={(e) => setCta(e.target.value)} />
        </Box>
      </VStack>

      {/* Preview */}
      <Box>
        <Text fontWeight="medium" mb={2}>
          미리보기
        </Text>
        <Box
          bg="gray.100"
          p={6}
          borderRadius="md"
          borderWidth="1px"
          borderColor="gray.300"
        >
          <VStack align="start" spacing={3}>
            <Text fontSize="2xl" fontWeight="bold">
              {title || '제목을 입력하세요'}
            </Text>
            <Text whiteSpace="pre-wrap">{body || '본문을 입력하세요'}</Text>
            {cta && (
              <Button 
                colorScheme="brand" 
                size="sm"
                onClick={() => {
                  if (onNavigateToGraph) {
                    onNavigateToGraph()
                    toast({
                      title: '그래프 탭으로 이동',
                      description: '데이터 시각화 그래프를 확인하세요.',
                      status: 'success',
                      duration: 2000,
                    })
                  } else {
                    toast({
                      title: '미리보기 버튼',
                      description: '이 버튼은 미리보기입니다. 실제 사용 시에는 데이터 탐색 페이지로 이동합니다.',
                      status: 'info',
                      duration: 3000,
                    })
                  }
                }}
              >
                {cta}
              </Button>
            )}
          </VStack>
        </Box>
      </Box>
    </VStack>
  )
}

