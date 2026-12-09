"use client";
/**
 * Keeps one broken section (an unexpected API field, a render bug) from taking
 * the whole page down. Shows a small retry card in its place and logs the error.
 */
import { Component, type ReactNode } from "react";

export class SectionBoundary extends Component<{ children: ReactNode; name: string; fallback?: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(`[section:${this.props.name}]`, error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    return (
      <div role="alert" className="flex items-center justify-between gap-3 rounded-lg bg-surface px-4 py-3 text-[14px] text-ink-2">
        <span>This part did not load.</span>
        <button type="button" onClick={() => this.setState({ error: null })} className="font-semibold text-link hover:underline">
          Try again
        </button>
      </div>
    );
  }
}
