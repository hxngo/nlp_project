import { Grid, VStack, Heading, Text, Spinner, Center } from '@chakra-ui/react'
import { useQuery } from '@tanstack/react-query'
import { jobsApi } from '../api/jobs'
import UploadPanel from '../components/UploadPanel'
import JobCard from '../components/JobCard'
import { useEffect } from 'react'

export default function HomePage() {
  const { data: jobs, isLoading, refetch } = useQuery({
    queryKey: ['jobs'],
    queryFn: () => jobsApi.listJobs(50, 0),
    refetchInterval: 3000, // Poll every 3 seconds for updates
  })

  return (
    <Grid templateColumns={{ base: '1fr', lg: '1fr 2fr' }} gap={8}>
      {/* Left: Upload panel */}
      <VStack align="stretch" spacing={4}>
        <VStack align="start" spacing={1}>
          <Heading size="lg">PDF 업로드</Heading>
          <Text color="gray.600">
            PDF 파일을 업로드하여 텍스트와 그래프를 추출하세요
          </Text>
        </VStack>
        <UploadPanel />
      </VStack>

      {/* Right: Job list */}
      <VStack align="stretch" spacing={4}>
        <VStack align="start" spacing={1}>
          <Heading size="lg">작업 목록</Heading>
          <Text color="gray.600">
            업로드된 PDF의 처리 상태를 확인하세요
          </Text>
        </VStack>

        {isLoading ? (
          <Center py={10}>
            <Spinner size="xl" />
          </Center>
        ) : jobs && jobs.length > 0 ? (
          <VStack align="stretch" spacing={4}>
            {jobs.map((job) => (
              <JobCard key={job.job_id} job={job} />
            ))}
          </VStack>
        ) : (
          <Center py={10}>
            <Text color="gray.500">아직 작업이 없습니다</Text>
          </Center>
        )}
      </VStack>
    </Grid>
  )
}

