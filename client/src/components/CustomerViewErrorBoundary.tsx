import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface CustomerViewErrorBoundaryProps {
  children: ReactNode;
  onClose?: () => void;
}

interface CustomerViewErrorBoundaryState {
  hasError: boolean;
}

export default class CustomerViewErrorBoundary extends Component<
  CustomerViewErrorBoundaryProps,
  CustomerViewErrorBoundaryState
> {
  state: CustomerViewErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): CustomerViewErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Customer details failed to render", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center space-y-3">
        <h2 className="font-semibold">Customer details could not be displayed</h2>
        <p className="text-sm text-muted-foreground">
          One of the customer or order records may be incomplete. No customer data was changed.
        </p>
        <div className="flex justify-center gap-2">
          <Button variant="outline" onClick={() => this.setState({ hasError: false })}>
            Try again
          </Button>
          {this.props.onClose && (
            <Button onClick={this.props.onClose}>Close details</Button>
          )}
        </div>
      </div>
    );
  }
}
