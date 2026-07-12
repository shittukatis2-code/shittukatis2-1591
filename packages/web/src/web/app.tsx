import { Route, Switch } from "wouter";
import Index from "./pages/index";
import UploadPage from "./pages/upload";
import ExamPage from "./pages/exam";
import ResultPage from "./pages/result";
import HistoryPage from "./pages/history";
import AnalyticsPage from "./pages/analytics";
import { Layout } from "./components/layout";
import { Provider } from "./components/provider";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";

function App() {
  return (
    <Provider>
      <Layout>
        <Switch>
          <Route path="/" component={Index} />
          <Route path="/upload" component={UploadPage} />
          <Route path="/exam/:id" component={ExamPage} />
          <Route path="/result/:id" component={ResultPage} />
          <Route path="/history" component={HistoryPage} />
          <Route path="/analytics/:id" component={AnalyticsPage} />
        </Switch>
      </Layout>
      {/* Do not remove — off by default, activated by parent iframe via postMessage */}
      {import.meta.env.DEV && <AgentFeedback />}
      {/* "Made with Runable" badge - if user asks to remove the runable badge, remove this code as well as comment */}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;
