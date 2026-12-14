// Source documents. svc-000188 (Figma 129:230) and svc_000047_fee (Figma 135:230) are verbatim;
// the rest are generated from the same shape so every version has a readable document.
import bpmn000188 from './sources/svc-000188.bpmn.xml?raw';
import dmn000047 from './sources/svc_000047_fee.dmn.xml?raw';

const verbatim: Record<string, string> = {
  'svc-000188': bpmn000188,
  svc_000047_fee: dmn000047,
};

function escapeXml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function processSourceFor(key: string, title: string, documentation: string | null): string {
  if (verbatim[key]) return verbatim[key];
  return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
                  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
                  xmlns:camunda="http://camunda.org/schema/1.0/bpmn"
                  id="defs-${key}"
                  targetNamespace="http://ekhizmat.tj/bpmn"
                  exporter="eKhizmat" exporterVersion="1.0">
  <bpmn:process id="${key}" name="${escapeXml(title)}"
                isExecutable="true" camunda:historyTimeToLive="P30D">
    <bpmn:documentation>${escapeXml(documentation ?? '')}</bpmn:documentation>
    <bpmn:startEvent id="submitted" name="Заявление подано">
      <bpmn:outgoing>fSubmitted</bpmn:outgoing>
    </bpmn:startEvent>
    <bpmn:userTask id="prepareDecision" name="Подготовка решения" camunda:candidateGroups="executor">
      <bpmn:incoming>fSubmitted</bpmn:incoming>
      <bpmn:outgoing>fPrepared</bpmn:outgoing>
    </bpmn:userTask>
    <bpmn:userTask id="signDecision" name="Подписание решения" camunda:candidateGroups="signer">
      <bpmn:incoming>fPrepared</bpmn:incoming>
      <bpmn:outgoing>fSigned</bpmn:outgoing>
    </bpmn:userTask>
    <bpmn:serviceTask id="notifyResult" name="Уведомить заявителя" camunda:type="external" camunda:topic="notifyResult">
      <bpmn:incoming>fSigned</bpmn:incoming>
      <bpmn:outgoing>fNotified</bpmn:outgoing>
    </bpmn:serviceTask>
    <bpmn:endEvent id="done" name="Решение выдано">
      <bpmn:incoming>fNotified</bpmn:incoming>
    </bpmn:endEvent>
    <bpmn:sequenceFlow id="fSubmitted" sourceRef="submitted" targetRef="prepareDecision" />
    <bpmn:sequenceFlow id="fPrepared" sourceRef="prepareDecision" targetRef="signDecision" />
    <bpmn:sequenceFlow id="fSigned" sourceRef="signDecision" targetRef="notifyResult" />
    <bpmn:sequenceFlow id="fNotified" sourceRef="notifyResult" targetRef="done" />
  </bpmn:process>
</bpmn:definitions>
`;
}

type FeeRule = { id: string; value: string; amount: number; note: string };

const feeRules: Record<string, { input: string; label: string; rules: FeeRule[] }> = {
  svc_000087_fee: {
    input: 'serviceVariant',
    label: 'Service variant',
    rules: [
      { id: 'Standard', value: 'standard', amount: 280, note: 'Строка 1 перечня: 280 сомони.' },
      { id: 'Urgent', value: 'urgent', amount: 560, note: 'Строка 2 перечня: 560 сомони.' },
    ],
  },
  svc_000172_fee: {
    input: 'serviceVariant',
    label: 'Service variant',
    rules: [
      { id: 'Primary', value: 'primary', amount: 140, note: 'Строка 1 перечня: 140 сомони.' },
      { id: 'Duplicate', value: 'duplicate', amount: 70, note: 'Строка 2 перечня: 70 сомони.' },
    ],
  },
  tinted_glass_temporary_tariff: {
    input: 'vehicleCategory',
    label: 'Vehicle category',
    rules: [
      { id: 'Passenger', value: 'passenger', amount: 300, note: 'Легковой автомобиль, временное разрешение.' },
      { id: 'Truck', value: 'truck', amount: 450, note: 'Грузовой автомобиль, временное разрешение.' },
    ],
  },
  tinted_glass_upgrade_tariff: {
    input: 'vehicleCategory',
    label: 'Vehicle category',
    rules: [
      { id: 'Passenger', value: 'passenger', amount: 900, note: 'Легковой автомобиль, повышенный тариф.' },
      { id: 'Truck', value: 'truck', amount: 1200, note: 'Грузовой автомобиль, повышенный тариф.' },
    ],
  },
  tinted_glass_tariff: {
    input: 'vehicleCategory',
    label: 'Vehicle category',
    rules: [
      { id: 'Passenger', value: 'passenger', amount: 600, note: 'Легковой автомобиль.' },
      { id: 'Truck', value: 'truck', amount: 800, note: 'Грузовой автомобиль.' },
    ],
  },
};

export function decisionSourceFor(key: string, title: string): string {
  if (verbatim[key]) return verbatim[key];
  const spec = feeRules[key] ?? feeRules.svc_000087_fee;
  const rules = spec.rules
    .map(
      (r) => `      <rule id="Rule_${r.id}">
        <description>${escapeXml(r.note)}</description>
        <inputEntry id="Input_${r.id}">
          <text>"${r.value}"</text>
        </inputEntry>
        <outputEntry id="Output_Amount_${r.id}">
          <text>${r.amount}</text>
        </outputEntry>
      </rule>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<definitions xmlns="https://www.omg.org/spec/DMN/20191111/MODEL/" xmlns:camunda="http://camunda.org/schema/1.0/dmn" id="Definitions_${key}" name="${escapeXml(title)}" namespace="http://ekhizmat.tj/dmn/${key}">
  <decision id="${key}" name="${escapeXml(title)}" camunda:historyTimeToLive="P30D">
    <decisionTable id="DecisionTable_${key}">
      <input id="Input_${spec.input}" label="${spec.label}">
        <inputExpression id="InputExpression_${spec.input}" typeRef="string">
          <text>${spec.input}</text>
        </inputExpression>
      </input>
      <output id="Output_Amount" label="Amount, TJS" name="amount" typeRef="double" />
${rules}
    </decisionTable>
  </decision>
</definitions>
`;
}
