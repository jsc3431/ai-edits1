"use client";

import { Component, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
  onClose: () => void;
}

export class ToolBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <p className="text-sm">這個選項暫時無法顯示，你的作品沒有遺失。請關閉後再試一次。</p>
        <Button
          variant="outline"
          onClick={() => {
            this.setState({ failed: false });
            this.props.onClose();
          }}
        >
          關閉
        </Button>
      </div>
    );
  }
}
