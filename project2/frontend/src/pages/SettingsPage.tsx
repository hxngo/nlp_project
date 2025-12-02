import {
  VStack,
  Heading,
  Box,
  Text,
  FormControl,
  FormLabel,
  Input,
  Button,
  useToast,
} from '@chakra-ui/react'
import { useState } from 'react'

export default function SettingsPage() {
  const [apiUrl, setApiUrl] = useState(
    import.meta.env.VITE_API_URL || 'http://localhost:8000'
  )
  const toast = useToast()

  const handleSave = () => {
    // In a real app, this would save to localStorage or backend
    toast({
      title: '설정 저장됨',
      status: 'success',
      duration: 2000,
    })
  }

  return (
    <VStack align="stretch" spacing={6} maxW="600px">
      <Heading size="lg">설정</Heading>

      <Box bg="white" p={6} borderRadius="lg" shadow="sm">
        <VStack align="stretch" spacing={4}>
          <FormControl>
            <FormLabel>API URL</FormLabel>
            <Input
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              placeholder="http://localhost:8000"
            />
          </FormControl>

          <Button colorScheme="brand" onClick={handleSave}>
            저장
          </Button>
        </VStack>
      </Box>

      <Box bg="white" p={6} borderRadius="lg" shadow="sm">
        <VStack align="start" spacing={2}>
          <Text fontWeight="medium">시스템 정보</Text>
          <Text fontSize="sm" color="gray.600">
            버전: 0.1.0
          </Text>
          <Text fontSize="sm" color="gray.600">
            프로젝트: PDF Extraction System
          </Text>
        </VStack>
      </Box>
    </VStack>
  )
}

