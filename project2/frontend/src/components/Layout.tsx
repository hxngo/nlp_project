import { ReactNode } from 'react'
import { Box, Flex, Heading, Container, Button, HStack, IconButton, useColorMode, Tooltip } from '@chakra-ui/react'
import { Link as RouterLink } from 'react-router-dom'
import { FileText, Moon, Sun } from 'lucide-react'

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const { colorMode, toggleColorMode } = useColorMode()

  return (
    <Box minH="100vh" bg={colorMode === 'light' ? 'gray.50' : 'gray.900'}>
      {/* Header */}
      <Box 
        bg={colorMode === 'light' ? 'white' : 'gray.800'} 
        borderBottom="1px" 
        borderColor={colorMode === 'light' ? 'gray.200' : 'gray.700'} 
        py={4}
      >
        <Container maxW="container.xl">
          <Flex justify="space-between" align="center">
            <RouterLink to="/">
              <HStack spacing={2}>
                <FileText size={28} />
                <Heading size="md">PDF Extraction System</Heading>
              </HStack>
            </RouterLink>
            <HStack spacing={4}>
              <Button
                as={RouterLink}
                to="/"
                variant="ghost"
                leftIcon={<FileText size={18} />}
              >
                작업 목록
              </Button>
              <Tooltip label={colorMode === 'light' ? '다크모드로 전환' : '라이트모드로 전환'}>
                <IconButton
                  aria-label="Toggle color mode"
                  icon={colorMode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
                  onClick={toggleColorMode}
                  variant="ghost"
                  size="md"
                />
              </Tooltip>
            </HStack>
          </Flex>
        </Container>
      </Box>

      {/* Main content */}
      <Container maxW="container.xl" py={8}>
        {children}
      </Container>
    </Box>
  )
}

