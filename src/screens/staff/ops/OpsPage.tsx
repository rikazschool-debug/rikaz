import React from "react";
import { SSubPage } from "../../../components/student/SKit";
import { STAFF_ITEM } from "../../../lib/staffNav";
import { OpsAutomation } from "./OpsAutomation";
import { OpsCalls } from "./OpsCalls";
import { OpsSupport } from "./OpsSupport";

type P = { onBack: () => void };
const page = (key: "support" | "calls" | "automation", Body: React.ComponentType): React.FC<P> => ({ onBack }) => (
  <SSubPage title={STAFF_ITEM[key].label} subtitle={STAFF_ITEM[key].hint} onBack={onBack}><Body /></SSubPage>
);
export const OpsSupportPage = page("support", OpsSupport);
export const OpsCallsPage = page("calls", OpsCalls as React.ComponentType);
export const OpsAutomationPage = page("automation", OpsAutomation);
