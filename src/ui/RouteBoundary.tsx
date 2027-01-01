import { Component, type ReactNode } from 'react'

export class RouteBoundary extends Component<
  { children: ReactNode; path: string },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidUpdate(previous: Readonly<{ path: string }>) {
    if (this.state.failed && previous.path !== this.props.path) this.setState({ failed: false })
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <section className="wrap reading" role="alert">
        <h1 className="title">Chưa mở được nội dung</h1>
        <p className="lead">
          Có thể kết nối bị gián đoạn hoặc bạn đang dùng một phiên bản cũ. Hãy thử tải lại trang.
        </p>
        <button className="btn run" type="button" onClick={() => window.location.reload()}>
          Tải lại trang
        </button>
      </section>
    )
  }
}
