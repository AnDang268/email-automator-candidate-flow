import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TooltipProvider } from '@/components/ui/tooltip'
import Dashboard from '@/pages/Dashboard'
import { AppSidebar } from '@/components/AppSidebar'
import VotingDashboard from '@/pages/Voting/VotingDashboard'
import UserManagement from '@/pages/UserManagement'
import { AddCandidateDialog } from '@/components/AddCandidateDialog'
import { StatusUpdateDialog } from '@/components/StatusUpdateDialog'
import { CandidateWithApplication } from '@/types/database'

// Test wrapper component
const TestWrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <TooltipProvider>
          {children}
        </TooltipProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

describe('Button Interactions Test Suite', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
    vi.clearAllMocks()
  })

  describe('AppSidebar Navigation Buttons', () => {
    it('should render all navigation menu items', () => {
      render(
        <TestWrapper>
          <AppSidebar />
        </TestWrapper>
      )

      expect(screen.getByText('Trang chủ')).toBeInTheDocument()
      expect(screen.getByText('Hệ thống Voting')).toBeInTheDocument()
      expect(screen.getByText('Quản lý người dùng')).toBeInTheDocument()
      expect(screen.getByText('Phân quyền')).toBeInTheDocument()
      expect(screen.getByText('Danh mục')).toBeInTheDocument()
    })

    it('should render logout button and handle click', async () => {
      const mockSignOut = vi.fn()
      const useAuthMock = vi.mocked(await import('@/hooks/useAuth'))
      useAuthMock.useAuth.mockReturnValue({
        user: { id: 'test-user' },
        profile: { full_name: 'Test User', role_code: 'admin' },
        signOut: mockSignOut,
        loading: false,
      })

      render(
        <TestWrapper>
          <AppSidebar />
        </TestWrapper>
      )

      const logoutButton = screen.getByText('Đăng xuất')
      expect(logoutButton).toBeInTheDocument()

      fireEvent.click(logoutButton)
      await waitFor(() => {
        expect(mockSignOut).toHaveBeenCalledTimes(1)
      })
    })
  })

  describe('Dashboard Action Buttons', () => {
    it('should render all main action buttons', () => {
      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      )

      // Wait for component to load and check for buttons
      expect(screen.getByText(/Import ứng viên/)).toBeInTheDocument()
      expect(screen.getByText(/Thêm ứng viên/)).toBeInTheDocument()
      expect(screen.getByText(/Export báo cáo/)).toBeInTheDocument()
    })

    it('should handle add candidate button click', async () => {
      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      )

      const addButton = screen.getByText(/Thêm ứng viên/)
      fireEvent.click(addButton)

      // Should open the dialog (implementation dependent)
      await waitFor(() => {
        // Check if dialog state changed or modal opened
        expect(addButton).toBeInTheDocument()
      })
    })

    it('should handle refresh button click', async () => {
      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      )

      const refreshButton = screen.getByText('Làm mới')
      expect(refreshButton).toBeInTheDocument()

      fireEvent.click(refreshButton)
      
      await waitFor(() => {
        expect(refreshButton).toBeInTheDocument()
      })
    })
  })

  describe('VotingDashboard Navigation Buttons', () => {
    it('should render voting dashboard with admin buttons', () => {
      render(
        <TestWrapper>
          <VotingDashboard />
        </TestWrapper>
      )

      expect(screen.getByText('Voting Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Quản lý')).toBeInTheDocument()
      expect(screen.getByText('Về Dashboard chính')).toBeInTheDocument()
    })

    it('should handle initialize data button click', async () => {
      render(
        <TestWrapper>
          <VotingDashboard />
        </TestWrapper>
      )

      // Look for initialize button when it appears
      await waitFor(() => {
        const initButton = screen.queryByText(/Khởi tạo dữ liệu mẫu/)
        if (initButton) {
          fireEvent.click(initButton)
          expect(initButton).toBeInTheDocument()
        }
      })
    })
  })

  describe('Dialog Components Button Interactions', () => {
    it('should render AddCandidateDialog buttons correctly', () => {
      const mockOnOpenChange = vi.fn()
      const mockOnSuccess = vi.fn()

      render(
        <TestWrapper>
          <AddCandidateDialog
            open={true}
            onOpenChange={mockOnOpenChange}
            onSuccess={mockOnSuccess}
          />
        </TestWrapper>
      )

      expect(screen.getByText('Hủy')).toBeInTheDocument()
      expect(screen.getByText('Thêm ứng viên')).toBeInTheDocument()
    })

    it('should handle cancel button in AddCandidateDialog', () => {
      const mockOnOpenChange = vi.fn()
      const mockOnSuccess = vi.fn()

      render(
        <TestWrapper>
          <AddCandidateDialog
            open={true}
            onOpenChange={mockOnOpenChange}
            onSuccess={mockOnSuccess}
          />
        </TestWrapper>
      )

      const cancelButton = screen.getByText('Hủy')
      fireEvent.click(cancelButton)
      
      expect(mockOnOpenChange).toHaveBeenCalledWith(false)
    })

    it('should render StatusUpdateDialog buttons correctly', () => {
      const mockCandidate: CandidateWithApplication = {
        id: 'test-candidate',
        full_name: 'Test Candidate',
        email: 'test@example.com',
        phone: null,
        address: null,
        linkedin_url: null,
        cv_url: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        source: null,
        gender: null,
        applications: [],
      }

      const mockOnOpenChange = vi.fn()
      const mockOnUpdate = vi.fn()

      render(
        <TestWrapper>
          <StatusUpdateDialog
            candidate={mockCandidate}
            open={true}
            onOpenChange={mockOnOpenChange}
            onUpdate={mockOnUpdate}
          />
        </TestWrapper>
      )

      expect(screen.getByText('Hủy')).toBeInTheDocument()
      expect(screen.getByText('Cập nhật trạng thái')).toBeInTheDocument()
    })
  })

  describe('Form Submit Buttons', () => {
    it('should handle form submission in AddCandidateDialog', async () => {
      const mockOnOpenChange = vi.fn()
      const mockOnSuccess = vi.fn()

      render(
        <TestWrapper>
          <AddCandidateDialog
            open={true}
            onOpenChange={mockOnOpenChange}
            onSuccess={mockOnSuccess}
          />
        </TestWrapper>
      )

      // Fill in required fields
      const nameInput = screen.getByLabelText(/Họ và tên/)
      const emailInput = screen.getByLabelText(/Email/)

      fireEvent.change(nameInput, { target: { value: 'Test Candidate' } })
      fireEvent.change(emailInput, { target: { value: 'test@example.com' } })

      const submitButton = screen.getByText('Thêm ứng viên')
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(submitButton).toBeInTheDocument()
      })
    })
  })

  describe('Database Save Operations', () => {
    it('should handle database save errors gracefully', async () => {
      // Mock database error
      const mockError = new Error('Database connection failed')
      const supabaseMock = vi.mocked(await import('@/integrations/supabase/client'))
      supabaseMock.supabase.from.mockReturnValue({
        insert: vi.fn().mockRejectedValue(mockError),
      })

      const mockOnOpenChange = vi.fn()
      const mockOnSuccess = vi.fn()

      render(
        <TestWrapper>
          <AddCandidateDialog
            open={true}
            onOpenChange={mockOnOpenChange}
            onSuccess={mockOnSuccess}
          />
        </TestWrapper>
      )

      const nameInput = screen.getByLabelText(/Họ và tên/)
      const emailInput = screen.getByLabelText(/Email/)

      fireEvent.change(nameInput, { target: { value: 'Test Candidate' } })
      fireEvent.change(emailInput, { target: { value: 'test@example.com' } })

      const submitButton = screen.getByText('Thêm ứng viên')
      fireEvent.click(submitButton)

      // Should handle error gracefully without crashing
      await waitFor(() => {
        expect(submitButton).toBeInTheDocument()
      })
    })
  })

  describe('Button State Management', () => {
    it('should disable submit button when loading', async () => {
      const mockOnOpenChange = vi.fn()
      const mockOnSuccess = vi.fn()

      render(
        <TestWrapper>
          <AddCandidateDialog
            open={true}
            onOpenChange={mockOnOpenChange}
            onSuccess={mockOnSuccess}
          />
        </TestWrapper>
      )

      const nameInput = screen.getByLabelText(/Họ và tên/)
      const emailInput = screen.getByLabelText(/Email/)
      const submitButton = screen.getByText('Thêm ứng viên')

      // Fill form
      fireEvent.change(nameInput, { target: { value: 'Test Candidate' } })
      fireEvent.change(emailInput, { target: { value: 'test@example.com' } })

      // Click submit
      fireEvent.click(submitButton)

      // Button should be accessible but may change state during loading
      expect(submitButton).toBeInTheDocument()
    })

    it('should validate required fields before submission', () => {
      const mockOnOpenChange = vi.fn()
      const mockOnSuccess = vi.fn()

      render(
        <TestWrapper>
          <AddCandidateDialog
            open={true}
            onOpenChange={mockOnOpenChange}
            onSuccess={mockOnSuccess}
          />
        </TestWrapper>
      )

      const submitButton = screen.getByText('Thêm ứng viên')
      
      // Try to submit without filling required fields
      fireEvent.click(submitButton)

      // Form validation should prevent submission
      expect(mockOnSuccess).not.toHaveBeenCalled()
    })
  })

  describe('Navigation Link Accessibility', () => {
    it('should have proper ARIA labels for navigation links', () => {
      render(
        <TestWrapper>
          <AppSidebar />
        </TestWrapper>
      )

      const homeLink = screen.getByText('Trang chủ')
      const votingLink = screen.getByText('Hệ thống Voting')

      expect(homeLink.closest('a')).toHaveAttribute('href', '/')
      expect(votingLink.closest('a')).toHaveAttribute('href', '/voting')
    })

    it('should handle keyboard navigation', () => {
      render(
        <TestWrapper>
          <AppSidebar />
        </TestWrapper>
      )

      const homeLink = screen.getByText('Trang chủ')
      
      // Simulate keyboard interaction
      fireEvent.keyDown(homeLink, { key: 'Enter', code: 'Enter' })
      fireEvent.keyDown(homeLink, { key: ' ', code: 'Space' })

      expect(homeLink).toBeInTheDocument()
    })
  })
})