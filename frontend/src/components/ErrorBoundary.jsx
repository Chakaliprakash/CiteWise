import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("CiteWise UI ErrorBoundary caught:", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="empty-box card" style={{ margin: "24px auto", maxWidth: 520 }}>
          <div className="empty-icon">
            <AlertTriangle size={20} />
          </div>
          <h3>Something went wrong in this view</h3>
          <p>{this.state.error?.message || "An unexpected rendering error occurred."}</p>
          <button type="button" className="btn btn-primary" onClick={this.handleReset}>
            <RotateCcw size={15} />
            Reload view
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
