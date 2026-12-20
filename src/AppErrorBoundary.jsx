import { Component } from "react";
import { useLocation } from "react-router-dom";
import ErrorPage from "./ErrorPage.jsx";

// When a page breaks, the whole site used to go blank. Now the teacher sees a friendly page with a Reload button.
// If the break is a file that can't load (a tab left open during a release), the page says there is a new version.
const OLD_FILES = /dynamically imported module|Importing a module script failed|Unable to preload|ChunkLoadError|Loading chunk|Loading CSS chunk/i;

class Boundary extends Component {
  state = { error: null, path: this.props.path };
  static getDerivedStateFromError(error) { return { error }; }
  // Going to another page (Back, or a link) tries again.
  static getDerivedStateFromProps(props, state) { return props.path !== state.path ? { error: null, path: props.path } : null; }
  componentDidCatch(error, info) { console.error(error, info?.componentStack); }
  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return <ErrorPage kind={OLD_FILES.test(`${error?.name} ${error?.message}`) ? "update" : "crash"} />;
  }
}

export default function AppErrorBoundary({ children }) {
  const { pathname } = useLocation();
  return <Boundary path={pathname}>{children}</Boundary>;
}
