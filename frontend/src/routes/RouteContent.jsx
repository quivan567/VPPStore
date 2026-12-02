import { Component, Suspense } from 'react'
import { useLocation } from 'react-router-dom'
import { ErrorState, Spinner } from '../components/ui'

class RouteErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidUpdate(previousProps) {
    if (this.state.failed && previousProps.pathname !== this.props.pathname) {
      this.setState({ failed: false })
    }
  }

  render() {
    if (this.state.failed) {
      return <ErrorState message="Trang chưa tải được. Vui lòng tải lại để tiếp tục." onRetry={() => window.location.reload()} />
    }
    return this.props.children
  }
}

export default function RouteContent({ children }) {
  const { pathname } = useLocation()
  return (
    <RouteErrorBoundary pathname={pathname}>
      <Suspense fallback={<Spinner className="min-h-[40dvh]" label="Đang tải trang…" />}>
        {children}
      </Suspense>
    </RouteErrorBoundary>
  )
}
