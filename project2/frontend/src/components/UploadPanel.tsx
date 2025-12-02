import { useCallback, useState } from 'react'
import {
  Box,
  Button,
  VStack,
  Text,
  FormControl,
  FormLabel,
  Input,
  NumberInput,
  NumberInputField,
  useToast,
} from '@chakra-ui/react'
import { useDropzone } from 'react-dropzone'
import { Upload } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { jobsApi } from '../api/jobs'
import { JobOptions } from '../types'

export default function UploadPanel() {
  const [options, setOptions] = useState<JobOptions>({
    dpi: 200,
    pages: '',
    top_p: 0.9,
    temperature: 0.2,
  })
  const toast = useToast()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const uploadMutation = useMutation({
    mutationFn: ({ file, options }: { file: File; options: JobOptions }) =>
      jobsApi.createJob(file, options),
    onSuccess: (data) => {
      toast({
        title: '업로드 성공',
        description: 'PDF 추출 작업이 시작되었습니다.',
        status: 'success',
        duration: 3000,
      })
      queryClient.invalidateQueries({ queryKey: ['jobs'] })
      // 자동으로 Job 상세 페이지로 이동
      navigate(`/jobs/${data.job_id}`)
    },
    onError: (error: any) => {
      toast({
        title: '업로드 실패',
        description: error.message || '파일 업로드 중 오류가 발생했습니다.',
        status: 'error',
        duration: 5000,
      })
    },
  })

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0]
        uploadMutation.mutate({ file, options })
      }
    },
    [options, uploadMutation]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
    },
    maxFiles: 1,
  })

  return (
    <Box bg="white" p={6} borderRadius="lg" shadow="sm">
      <VStack spacing={6} align="stretch">
        {/* Upload area */}
        <Box
          {...getRootProps()}
          border="2px dashed"
          borderColor={isDragActive ? 'brand.500' : 'gray.300'}
          borderRadius="md"
          p={10}
          textAlign="center"
          cursor="pointer"
          bg={isDragActive ? 'brand.50' : 'gray.50'}
          transition="all 0.2s"
          _hover={{ borderColor: 'brand.500', bg: 'brand.50' }}
        >
          <input {...getInputProps()} />
          <VStack spacing={2}>
            <Upload size={48} />
            <Text fontSize="lg" fontWeight="medium">
              {isDragActive ? 'PDF 파일을 놓으세요' : 'PDF 파일을 드래그하거나 클릭하세요'}
            </Text>
            <Text fontSize="sm" color="gray.600">
              최대 100MB까지 업로드 가능
            </Text>
          </VStack>
        </Box>

        {/* Options */}
        <VStack spacing={4} align="stretch">
          <Text fontSize="lg" fontWeight="medium">
            추출 옵션
          </Text>

          <FormControl>
            <FormLabel>DPI</FormLabel>
            <NumberInput
              value={options.dpi}
              onChange={(_, val) => setOptions({ ...options, dpi: val })}
              min={72}
              max={600}
            >
              <NumberInputField />
            </NumberInput>
          </FormControl>

          <FormControl>
            <FormLabel>페이지 범위 (예: 1-5,10)</FormLabel>
            <Input
              value={options.pages}
              onChange={(e) => setOptions({ ...options, pages: e.target.value })}
              placeholder="전체 페이지"
            />
          </FormControl>

          <FormControl>
            <FormLabel>Top P</FormLabel>
            <NumberInput
              value={options.top_p}
              onChange={(_, val) => setOptions({ ...options, top_p: val })}
              min={0}
              max={1}
              step={0.1}
            >
              <NumberInputField />
            </NumberInput>
          </FormControl>

          <FormControl>
            <FormLabel>Temperature</FormLabel>
            <NumberInput
              value={options.temperature}
              onChange={(_, val) => setOptions({ ...options, temperature: val })}
              min={0}
              max={2}
              step={0.1}
            >
              <NumberInputField />
            </NumberInput>
          </FormControl>
        </VStack>
      </VStack>
    </Box>
  )
}

