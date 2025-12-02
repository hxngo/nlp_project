import {
  Box,
  HStack,
  VStack,
  Text,
  Badge,
  Progress,
  IconButton,
  useToast,
} from '@chakra-ui/react'
import { Link as RouterLink } from 'react-router-dom'
import { Eye, Trash2, FileText } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { jobsApi } from '../api/jobs'
import { Job } from '../types'

interface JobCardProps {
  job: Job
}

export default function JobCard({ job }: JobCardProps) {
  const toast = useToast()
  const queryClient = useQueryClient()

  const deleteMutation = useMutation({
    mutationFn: () => jobsApi.deleteJob(job.job_id),
    onSuccess: () => {
      toast({
        title: '작업 삭제됨',
        status: 'success',
        duration: 2000,
      })
      queryClient.invalidateQueries({ queryKey: ['jobs'] })
    },
  })

  const statusColors: Record<string, string> = {
    PENDING: 'gray',
    PROCESSING: 'blue',
    COMPLETED: 'green',
    FAILED: 'red',
    CANCELLED: 'orange',
  }

  const statusText: Record<string, string> = {
    PENDING: '대기 중',
    PROCESSING: '처리 중',
    COMPLETED: '완료',
    FAILED: '실패',
    CANCELLED: '취소됨',
  }

  return (
    <Box
      bg="white"
      p={5}
      borderRadius="lg"
      shadow="sm"
      borderWidth="1px"
      borderColor="gray.200"
      _hover={{ shadow: 'md' }}
      transition="all 0.2s"
    >
      <VStack align="stretch" spacing={3}>
        <HStack justify="space-between">
          <HStack spacing={3}>
            <FileText size={24} />
            <VStack align="start" spacing={0}>
              <Text fontWeight="medium">{job.filename}</Text>
              <Text fontSize="xs" color="gray.600">
                Job ID: {job.job_id.slice(0, 8)}...
              </Text>
            </VStack>
          </HStack>
          <Badge colorScheme={statusColors[job.status]}>
            {statusText[job.status]}
          </Badge>
        </HStack>

        {job.status === 'PROCESSING' && (
          <Box>
            <Progress value={job.progress} colorScheme="blue" size="sm" />
            <Text fontSize="xs" color="gray.600" mt={1}>
              {job.progress}% 완료
            </Text>
          </Box>
        )}

        {job.total_pages && (
          <Text fontSize="sm" color="gray.600">
            총 {job.total_pages} 페이지
          </Text>
        )}

        {job.error_message && (
          <Text fontSize="sm" color="red.600">
            오류: {job.error_message}
          </Text>
        )}

        <HStack justify="flex-end" spacing={2}>
          {job.status === 'COMPLETED' && (
            <IconButton
              as={RouterLink}
              to={`/jobs/${job.job_id}`}
              aria-label="결과 보기"
              icon={<Eye size={18} />}
              size="sm"
              colorScheme="brand"
            />
          )}
          <IconButton
            aria-label="삭제"
            icon={<Trash2 size={18} />}
            size="sm"
            colorScheme="red"
            variant="ghost"
            onClick={() => deleteMutation.mutate()}
            isLoading={deleteMutation.isPending}
          />
        </HStack>
      </VStack>
    </Box>
  )
}

