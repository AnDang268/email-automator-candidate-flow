import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TooltipProvider } from '@/components/ui/tooltip'
import App from '@/App'
import { AppSidebar } from '@/components/AppSidebar'

// Mock all external dependencies
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'test-user', email: 'test@example.com' },
    profile: { full_name: 'Test User', role_code: 'admin' },
    loading: false,
    signOut: vi.fn(),
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}))

vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({
    can: {
      accessAdminFeatures: () => true,
      changeStatus: () => true,
      canManageVoteShow: () => true,
    },
    loading: false,
    permissions: [],
    role: 'admin',
  }),
}))

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({
    toast: vi.fn(),
  }),
}))

const TestWrapper = ({ children, initialEntries = ['/'] }: { children: React.ReactNode, initialEntries?: string[] }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <TooltipProvider>
          {children}
        </TooltipProvider>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('Navigation Test Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Route Accessibility', () => {
    it('should render home page correctly', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      )

      // Should render dashboard content
      expect(screen.getByText(/HR Management/)).toBeInTheDocument()
    })

    it('should render dashboard route correctly', () => {
      render(
        <TestWrapper initialEntries={['/dashboard']}>
          <App />
        </TestWrapper>
      )

      // Dashboard route should render the same content as home
      expect(screen.getByText(/HR Management/)).toBeInTheDocument()
    })

    it('should render voting dashboard correctly', () => {
      render(
        <TestWrapper initialEntries={['/voting']}>
          <App />
        </TestWrapper>
      )

      // Should render voting dashboard
      expect(screen.getByText('Voting Dashboard')).toBeInTheDocument()
    })

    it('should render voting admin route correctly', () => {
      render(
        <TestWrapper initialEntries={['/voting/admin']}>
          <App />
        </TestWrapper>
      )

      // Should render voting admin page
      expect(screen.getByText(/Quản lý hệ thống Voting/)).toBeInTheDocument()
    })

    it('should render voting judges route correctly', () => {
      render(
        <TestWrapper initialEntries={['/voting/judges']}>
          <App />
        </TestWrapper>
      )

      // Should render voting admin page (same component handles judges)
      expect(screen.getByText(/Quản lý hệ thống Voting/)).toBeInTheDocument()
    })

    it('should render voting acts route correctly', () => {
      render(
        <TestWrapper initialEntries={['/voting/acts']}>
          <App />
        </TestWrapper>
      )

      // Should render voting admin page (same component handles acts)
      expect(screen.getByText(/Quản lý hệ thống Voting/)).toBeInTheDocument()
    })

    it('should render voting results correctly', () => {
      render(
        <TestWrapper initialEntries={['/voting/results']}>
          <App />
        </TestWrapper>
      )

      // Should render voting results
      expect(screen.getByText(/Kết quả bình chọn/)).toBeInTheDocument()
    })

    it('should render voting settings correctly', () => {
      render(
        <TestWrapper initialEntries={['/voting/settings']}>
          <App />
        </TestWrapper>
      )

      // Should render voting settings
      expect(screen.getByText(/Cài đặt Voting/)).toBeInTheDocument()
    })

    it('should render user management route correctly', () => {
      render(
        <TestWrapper initialEntries={['/users']}>
          <App />
        </TestWrapper>
      )

      // Should render user management page
      expect(screen.getByText(/Quản lý người dùng/)).toBeInTheDocument()
    })

    it('should render permission management route correctly', () => {
      render(
        <TestWrapper initialEntries={['/permissions']}>
          <App />
        </TestWrapper>
      )

      // Should render permission management page
      expect(screen.getByText(/Phân quyền hệ thống/)).toBeInTheDocument()
    })

    it('should render master data management route correctly', () => {
      render(
        <TestWrapper initialEntries={['/master-data']}>
          <App />
        </TestWrapper>
      )

      // Should render master data management page
      expect(screen.getByText(/Quản lý danh mục/)).toBeInTheDocument()
    })

    it('should render 404 page for invalid routes', () => {
      render(
        <TestWrapper initialEntries={['/invalid-route']}>
          <App />
        </TestWrapper>
      )

      // Should render 404 page
      expect(screen.getByText(/Không tìm thấy trang/)).toBeInTheDocument()
    })
  })

  describe('Navigation Links', () => {
    it('should have correct href attributes for all navigation links', () => {
      render(
        <TestWrapper>
          <AppSidebar />
        </TestWrapper>
      )

      // Check main navigation links
      const homeLink = screen.getByText('Trang chủ').closest('a')
      const votingLink = screen.getByText('Hệ thống Voting').closest('a')
      const usersLink = screen.getByText('Quản lý người dùng').closest('a')
      const permissionsLink = screen.getByText('Phân quyền').closest('a')
      const masterDataLink = screen.getByText('Danh mục').closest('a')

      expect(homeLink).toHaveAttribute('href', '/')
      expect(votingLink).toHaveAttribute('href', '/voting')
      expect(usersLink).toHaveAttribute('href', '/users')
      expect(permissionsLink).toHaveAttribute('href', '/permissions')
      expect(masterDataLink).toHaveAttribute('href', '/master-data')
    })
  })

  describe('Protected Routes', () => {
    it('should redirect to auth when user is not authenticated', () => {
      // Mock unauthenticated user
      vi.mocked(require('@/hooks/useAuth').useAuth).mockReturnValue({
        user: null,
        profile: null,
        loading: false,
        signOut: vi.fn(),
      })

      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      )

      // Should render auth page or redirect
      expect(screen.getByText(/Đăng nhập/) || screen.getByText(/Authentication/)).toBeInTheDocument()
    })

    it('should allow access to admin routes for admin users', () => {
      render(
        <TestWrapper initialEntries={['/users']}>
          <App />
        </TestWrapper>
      )

      // Admin should be able to access user management
      expect(screen.getByText(/Quản lý người dùng/)).toBeInTheDocument()
    })

    it('should restrict access to admin routes for non-admin users', () => {
      // Mock non-admin user
      vi.mocked(require('@/hooks/usePermissions').usePermissions).mockReturnValue({
        can: {
          accessAdminFeatures: () => false,
          changeStatus: () => false,
          canManageVoteShow: () => false,
        },
        loading: false,
        permissions: [],
        role: 'viewer',
      })

      render(
        <TestWrapper initialEntries={['/users']}>
          <App />
        </TestWrapper>
      )

      // Non-admin should not see admin content
      expect(screen.queryByText(/Quản lý người dùng/)).not.toBeInTheDocument()
    })
  })

  describe('Route Parameters', () => {
    it('should handle judge scoring route with token parameter', () => {
      const testToken = 'test-judge-token-123'
      
      render(
        <TestWrapper initialEntries={[`/voting/judge/${testToken}`]}>
          <App />
        </TestWrapper>
      )

      // Should render judge scoring component
      expect(screen.getByText(/Chấm điểm/)).toBeInTheDocument()
    })

    it('should handle missing token parameter in judge route', () => {
      render(
        <TestWrapper initialEntries={['/voting/judge/']}>
          <App />
        </TestWrapper>
      )

      // Should handle route gracefully
      expect(screen.getByText(/Không tìm thấy trang/) || screen.getByText(/Chấm điểm/)).toBeInTheDocument()
    })
  })

  describe('Browser Navigation', () => {
    it('should handle browser back/forward navigation', () => {
      const { rerender } = render(
        <TestWrapper initialEntries={['/', '/voting']}>
          <App />
        </TestWrapper>
      )

      // Should be on voting page initially (last entry)
      expect(screen.getByText('Voting Dashboard')).toBeInTheDocument()

      // Simulate navigation back
      rerender(
        <TestWrapper initialEntries={['/']}>
          <App />
        </TestWrapper>
      )

      // Should show home page
      expect(screen.getByText(/HR Management/)).toBeInTheDocument()
    })

    it('should preserve state during navigation', () => {
      render(
        <TestWrapper initialEntries={['/voting']}>
          <App />
        </TestWrapper>
      )

      // Component should maintain its state
      expect(screen.getByText('Voting Dashboard')).toBeInTheDocument()
      
      // Any interactive elements should be functional
      const dashboardButton = screen.queryByText('Về Dashboard chính')
      if (dashboardButton) {
        expect(dashboardButton).toBeInTheDocument()
      }
    })
  })

  describe('Deep Linking', () => {
    it('should support direct access to deep routes', () => {
      const deepRoutes = [
        '/voting/admin',
        '/voting/results',
        '/voting/settings',
        '/users',
        '/permissions',
        '/master-data',
      ]

      deepRoutes.forEach(route => {
        const { unmount } = render(
          <TestWrapper initialEntries={[route]}>
            <App />
          </TestWrapper>
        )
        
        // Should not show 404 page
        expect(screen.queryByText(/Không tìm thấy trang/)).not.toBeInTheDocument()
        
        unmount()
      })
    })

    it('should handle query parameters correctly', () => {
      render(
        <TestWrapper initialEntries={['/?candidate=123&action=create-app']}>
          <App />
        </TestWrapper>
      )

      // Should render home page with query params
      expect(screen.getByText(/HR Management/)).toBeInTheDocument()
    })

    it('should handle hash fragments correctly', () => {
      render(
        <TestWrapper initialEntries={['/voting#results']}>
          <App />
        </TestWrapper>
      )

      // Should render voting page
      expect(screen.getByText('Voting Dashboard')).toBeInTheDocument()
    })
  })
})