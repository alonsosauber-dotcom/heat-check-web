"use client";
import { Component, type ReactNode } from "react";

// Si el 3D falla (shader, memoria, contexto perdido), la página sigue funcionando con un respaldo.
export default class SafeCanvas extends Component<{ children: ReactNode; fallback?: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err: unknown) { console.warn("[3D] desactivado:", err); }
  componentDidMount() { window.addEventListener("webglcontextlost", this.lost, true); }
  componentWillUnmount() { window.removeEventListener("webglcontextlost", this.lost, true); }
  lost = (e: Event) => { e.preventDefault(); this.setState({ failed: true }); };
  render() { return this.state.failed ? (this.props.fallback ?? null) : this.props.children; }
}
