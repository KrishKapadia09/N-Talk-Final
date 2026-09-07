import { Component } from "react";
import ErrorPage from "./ErrorPage";

export default class ErrorBoundary extends Component {
  state = { hasError: false, message: "" };

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || "Something went wrong" };
  }

  componentDidCatch(error, info) {
    console.error("UI crash:", error, info);
  }

  // Try a soft reset first (clears the crashed subtree without losing the
  // rest of the app's JS state); if the same error keeps recurring, a
  // second click forces a full reload since state may be corrupted.
  handleReset = () => {
    if (this._resetOnce) {
      window.location.reload();
      return;
    }
    this._resetOnce = true;
    this.setState({ hasError: false, message: "" });
  };

  render() {
    if (this.state.hasError) {
      return (
        <ErrorPage
          variant="500"
          onAction={this.handleReset}
          actionLabel="Try again"
        />
      );
    }
    return this.props.children;
  }
}