import { AppRouter } from "./app/router";

/** Application composition only; domain pages live in feature modules. */
export default function App() {
  return <AppRouter />;
}
