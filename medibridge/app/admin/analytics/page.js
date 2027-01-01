import { Heading } from "../../../components/ui/primitives";
import AnalyticsView from "./analytics-view";

export const metadata = {
  title: "Platform insights",
};

export default function AdminAnalyticsPage() {
  return (
    <>
      <Heading title="Platform insights">
        A privacy-conscious pulse check on sign-ups, appointments and provider coverage.
      </Heading>
      <AnalyticsView />
    </>
  );
}
