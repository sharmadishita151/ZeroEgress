import { DocumentDomain } from '@shared/schemas';

export interface SamplePreset {
  id: string;
  name: string;
  domain: DocumentDomain;
  format: 'TEXT' | 'CSV';
  description: string;
  content: string;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'app-logs',
    name: 'Payment Gateway Error Log',
    domain: 'APPLICATION_LOGS',
    format: 'TEXT',
    description: 'Production access log containing cards, IPs, emails, timestamps, and order IDs',
    content: `[2026-11-27T08:14:22.108Z] INFO  [PaymentWorker-8] Incoming charge intent for user priya.sharma@finbank.in
[2026-11-27T08:14:22.115Z] DEBUG [PaymentGateway] Client Remote IP: 172.16.254.1 (X-Forwarded-For: 203.0.113.45)
[2026-11-27T08:14:22.120Z] DEBUG [PaymentGateway] Payment token bound to test card: 4532 0151 1283 0366 (Visa Test Valid Luhn)
[2026-11-27T08:14:22.124Z] DEBUG [PaymentGateway] Secondary backup card on file: 5425-2334-3010-9184 (Mastercard Test Valid Luhn)
[2026-11-27T08:14:22.130Z] WARN  [PaymentGateway] Transaction tracking orderRef: 9812491204910249 (Non-Luhn Order Sequence ID)
[2026-11-27T08:14:22.135Z] ERROR [CheckoutService] Webhook notification failed to https://billing.example.com/hooks/user.name+billing@company.co.in
[2026-11-27T08:14:22.140Z] DEBUG [AppMetrics] Release version 2.14.0 active on cluster node 10.0.4.12
[2026-11-27T08:14:22.142Z] INFO  [SupportService] Contact SMS dispatched to customer phone: +91 98201 44510`,
  },
  {
    id: 'kyc-ticket',
    name: 'Customer KYC Support Ticket',
    domain: 'SUPPORT_TICKETS',
    format: 'TEXT',
    description: 'Customer grievance with Aadhaar, PAN, phone number, and address proofs',
    content: `Ticket ID: #TK-89421
Created: 2026-11-27 09:30 AM IST
Requester: Rajesh Kumar (rajesh.kumar99@synthcorp.test)
Phone: +91 98765 43210
Customer State: Maharashtra, India

Issue Summary:
"Hello Support, I am attempting to complete my Video-KYC verification on the portal.
My Indian Income Tax PAN is ABCDE1234F (Individual status).
My Aadhaar identity number is 4991 2345 6789 (Verhoeff Checksum Valid).
I previously also tried with my secondary phone +1-415-555-0192.
My portal session was initiated from office IP address 192.168.1.104.
Kindly verify why the automated verification failed with error code ERR-1049182049."`,
  },
  {
    id: 'hr-resume',
    name: 'HR Candidate Resume & Profile',
    domain: 'HR_RESUMES',
    format: 'TEXT',
    description: 'Candidate resume containing contact info, PAN, Aadhaar, and national identifiers',
    content: `ARJUN VENKATESH — SENIOR SECURITY ARCHITECT
Email: arjun.venkatesh@example.org | Alternative: arjun.sec@example.net
Mobile: +91-9123456780 | Work Desk: +1-202-555-0188
GitHub: github.com/arjun-v | Portfolio IP: 198.51.100.24

COMPLIANCE & TAX IDENTIFIERS:
Permanent Account Number (PAN): BDFPA5432K (Individual P-code)
Aadhaar UID: 5432 1098 7654 (Verhoeff Verified)
Residential Address: Flat 402, Green Meadows, Bengaluru 560034
Emergency Contact: Priya Venkatesh (+91 99887 76655)`,
  },
  {
    id: 'clinical-note',
    name: 'Clinical Triage & Patient Note',
    domain: 'CLINICAL_NOTES',
    format: 'TEXT',
    description: 'Hospital patient triage summary with medical ID, physician IP, and emergency contact',
    content: `ST. JUDE REGIONAL HEALTHCARE — EMERGENCY CLINICAL NOTE
Date: 2026-11-27 | Admission Time: 04:15 AM
Attending Physician: Dr. Sarah Jenkins (s.jenkins@healthcare.example.com)
Terminal Station IP: 10.240.12.88

Patient Name: David M. Miller
DOB: 1984-06-12 | Contact Phone: +1-617-555-0143
Billing Card for Co-Pay: 4111 1111 1111 1111 (Visa Valid Luhn)
Insurance Policy ID: POL-849204919024 (Non-Luhn Alphanumeric Policy)
Emergency Contact Email: family.miller@example.com

Clinical Observations:
Patient presented with acute gastrointestinal distress following international travel.
Telemetry vitals monitored via bedside workstation 192.168.4.15. Patient discharged with instructions.`,
  },
  {
    id: 'csv-crm',
    name: 'CRM Customer Export CSV',
    domain: 'TABULAR_CSV',
    format: 'CSV',
    description: 'Multi-row CSV with quoted cells, emails, credit cards, phones, and PAN numbers',
    content: `customer_id,full_name,email,phone,tax_identifier,payment_card,office_ip,notes
CUST-001,Ananya Roy,ananya.roy@example.com,"+91 98300 12345",AAAPR1234K,4532015112830366,192.168.10.15,"VIP client, requested strict privacy"
CUST-002,Marcus Vance,marcus.v@synthcorp.test,"+1-312-555-0177",BLRPA9876M,5425233430109184,10.0.1.50,"Renewal scheduled for next month"
CUST-003,"Patel, Vikram",vikram.patel@example.org,"+91-98450-98765",CRFPA4321N,4012888888881881,172.16.5.20,"Address contains embedded comma, Mumbai, MH"
CUST-004,Elena Rostova,elena.r@example.net,"+1-206-555-0199",DEFPA7890P,49927398716,198.51.100.80,"Account verified with two-factor authentication"`,
  },
];
