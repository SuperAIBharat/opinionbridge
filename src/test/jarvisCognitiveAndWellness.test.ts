import { describe, it, expect } from 'vitest';
import { processJarvisCognitiveInput } from '../ai/jarvisBrain';
import { ALLOPATHIC_MEDICATIONS, EVERYDAY_WELLNESS_GUIDELINES } from '../data/medicationKnowledgeGraph';

describe('Jarvis Cognitive Brain: Allopathy, Everyday Wellness & Pain Analysis', () => {
  it('correctly retrieves allopathic pharmacology insights for Lisinopril', () => {
    const thought = processJarvisCognitiveInput('What is Lisinopril used for?', 'en-IN');
    expect(thought.detectedIntent).toBe('medication_inquiry');
    expect(thought.allopathicClass).toContain('ACE Inhibitor');
    expect(thought.uiDisplayResponse).toContain('Lisinopril');
    expect(thought.relatedDoctorQuestions?.length).toBeGreaterThan(0);
    expect(thought.monitoringLabs).toBeDefined();
  });

  it('provides allopathic brand cross-references and second-opinion switching rationale', () => {
    const thought = processJarvisCognitiveInput('Doctor switched me to Lipitor', 'en-IN');
    expect(thought.detectedIntent).toBe('medication_inquiry');
    expect(thought.allopathicClass).toContain('Statin');
    expect(thought.uiDisplayResponse).toContain('Atorvastatin');
    expect(thought.spokenResponse).toContain('Atorvastatin');
  });

  it('supports everyday home wellness and hydration advice for cold and congestion', () => {
    const thought = processJarvisCognitiveInput('I have a bad cold and runny nose. What home care helps?', 'en-IN');
    expect(thought.detectedIntent).toBe('everyday_wellness');
    expect(thought.spokenResponse).toContain('warm water');
    expect(thought.uiDisplayResponse).toContain('Hydration');
    expect(thought.wellnessTips?.length).toBeGreaterThan(0);
  });

  it('supports sore throat salt water gargle guidance', () => {
    const thought = processJarvisCognitiveInput('My throat hurts and sore throat gargle tips', 'en-IN');
    expect(thought.detectedIntent).toBe('everyday_wellness');
    expect(thought.uiDisplayResponse).toContain('salt water');
  });

  it('analyzes back pain audio query with posture and comfort guidance', () => {
    const thought = processJarvisCognitiveInput('I have severe lower back pain and stiffness after sitting', 'en-IN');
    expect(thought.detectedIntent).toBe('pain_analysis');
    expect(thought.uiDisplayResponse).toContain('Lower Back & Spine Care');
    expect(thought.wellnessTips).toContain('Firm ergonomic lumbar support while seated.');
    expect(thought.relatedDoctorQuestions?.length).toBeGreaterThan(0);
  });

  it('analyzes knee and joint stiffness with non-NSAID cardiovascular caution', () => {
    const thought = processJarvisCognitiveInput('My knee joint hurts when walking', 'en-IN');
    expect(thought.detectedIntent).toBe('pain_analysis');
    expect(thought.uiDisplayResponse).toContain('Knee & Peripheral Joint Support');
    expect(thought.uiDisplayResponse).toContain('Avoid oral NSAIDs');
  });

  it('delivers native Hindi responses for allopathic medicine inquiries', () => {
    const thought = processJarvisCognitiveInput('लोसार्टन दवा की जानकारी दें', 'hi-IN');
    expect(thought.detectedIntent).toBe('medication_inquiry');
    expect(thought.spokenResponse).toContain('लोसार्टन');
    expect(thought.spokenResponse).toContain('डॉक्टर');
  });

  it('delivers native Bengali responses for everyday wellness and pain queries', () => {
    const thought = processJarvisCognitiveInput('আমার পিঠ এবং কোমর ব্যথা করছে', 'bn-IN');
    expect(thought.detectedIntent).toBe('pain_analysis');
    expect(thought.spokenResponse).toContain('পিঠ বা কোমরের ব্যথায়');
  });

  it('prioritizes emergency red-flags over allopathy and wellness advice', () => {
    const thought = processJarvisCognitiveInput('I took my aspirin but now have severe crushing chest pressure radiating to my jaw', 'en-IN');
    expect(thought.detectedIntent).toBe('emergency_red_flag');
    expect(thought.triggeredAction).toBe('navigate_emergency');
  });

  it('contains comprehensive allopathic medication coverage and everyday guidelines', () => {
    expect(ALLOPATHIC_MEDICATIONS.length).toBeGreaterThanOrEqual(10);
    expect(EVERYDAY_WELLNESS_GUIDELINES.length).toBeGreaterThanOrEqual(4);
  });

  it('correctly triages cardiology symptoms to Cardiology department with diagnostics and wellness', () => {
    const thought = processJarvisCognitiveInput('Which doctor should I see for heart palpitations and high blood pressure?', 'en-IN');
    expect(thought.detectedIntent).toBe('department_triage');
    expect(thought.departmentTriage?.departmentName).toContain('Cardiology');
    expect(thought.departmentTriage?.specialistTitle).toContain('Cardiologist');
    expect(thought.departmentTriage?.diagnosticsToBring).toEqual(
      expect.arrayContaining([expect.stringContaining('ECG')])
    );
    expect(thought.wellnessTips?.length).toBeGreaterThan(0);
    expect(thought.relatedDoctorQuestions?.length).toBeGreaterThan(0);
  });

  it('triages joint and orthopedic symptoms to Orthopedics department', () => {
    const thought = processJarvisCognitiveInput('What department or doctor should I visit for knee arthritis and spine stiffness?', 'en-IN');
    expect(thought.detectedIntent).toBe('department_triage');
    expect(thought.departmentTriage?.departmentName).toContain('Orthopedics');
    expect(thought.departmentTriage?.diagnosticsToBring).toEqual(
      expect.arrayContaining([expect.stringContaining('X-Ray')])
    );
  });

  it('triages chronic cough and respiratory symptoms to Pulmonology department', () => {
    const thought = processJarvisCognitiveInput('Which specialist doctor should I consult for persistent chronic cough and wheezing?', 'en-IN');
    expect(thought.detectedIntent).toBe('department_triage');
    expect(thought.departmentTriage?.departmentName).toContain('Pulmonology');
    expect(thought.departmentTriage?.specialistTitle).toContain('Pulmonologist');
  });

  it('provides native Hindi department triage for patient referral', () => {
    const thought = processJarvisCognitiveInput('छाती में भारीपन के लिए किस डॉक्टर को दिखाना चाहिए?', 'hi-IN');
    expect(thought.detectedIntent).toBe('department_triage');
    expect(thought.spokenResponse).toContain('कार्डियोलॉजी');
    expect(thought.spokenResponse).toContain('हृदय रोग विशेषज्ञ');
  });

  it('provides native Bengali department triage for patient referral', () => {
    const thought = processJarvisCognitiveInput('হৃদযন্ত্র বা বুকের ব্যথার জন্য কোন ডাক্তার দেখানো উচিত?', 'bn-IN');
    expect(thought.detectedIntent).toBe('department_triage');
    expect(thought.spokenResponse).toContain('কার্ডিওলজি');
    expect(thought.spokenResponse).toContain('হৃদরোগ বিশেষজ্ঞ');
  });

  it('handles conversational audio check-ins without repetitive robotic loop', () => {
    const thought = processJarvisCognitiveInput('Hello Jarvis, can you hear me?', 'en-IN');
    expect(thought.detectedIntent).toBe('general_conversation');
    expect(thought.spokenResponse).toContain('hear you loud and clear');
  });

  it('recognizes single wake-word Jarvis and Hey Jarvis with empathetic response', () => {
    const thought1 = processJarvisCognitiveInput('Jarvis', 'en-IN');
    expect(thought1.detectedIntent).toBe('general_conversation');
    expect(thought1.spokenResponse).toContain('Jarvis');

    const thought2 = processJarvisCognitiveInput('Hey Jarvis', 'en-IN');
    expect(thought2.detectedIntent).toBe('general_conversation');
    expect(thought2.spokenResponse).toContain('Jarvis');
  });

  it('answers pharmacy price variation and generic bioequivalence queries (ITCH 91.0 / 76.0)', () => {
    const thought = processJarvisCognitiveInput('What is the pharmacy price variation for generic vs brand medicines?', 'en-IN');
    expect(thought.detectedIntent).toBe('pharmacology_transparency');
    expect(thought.spokenResponse).toContain('30 to 50 percent');
    expect(thought.uiDisplayResponse).toContain('Pharmacology Transparency');
    expect(thought.relatedDoctorQuestions?.length).toBeGreaterThan(0);
  });

  it('answers rural mobile diagnostics and female privacy queries (ITCH 79.5 / 78.5)', () => {
    const thought = processJarvisCognitiveInput('How do rural mobile diagnostic vans and doorstep sample collection help?', 'en-IN');
    expect(thought.detectedIntent).toBe('rural_health_access');
    expect(thought.spokenResponse).toContain('30 to 50 kilometer');
    expect(thought.triggeredAction).toBe('navigate_rural');
  });

  it('answers FHIR record portability and hospital transfer queries (ITCH 80.0 / 73.5)', () => {
    const thought = processJarvisCognitiveInput('Can I export this comparison as a portable record or FHIR bundle for a hospital?', 'en-IN');
    expect(thought.detectedIntent).toBe('fhir_portability');
    expect(thought.spokenResponse).toContain('HL7 FHIR');
    expect(thought.uiDisplayResponse).toContain('HL7 FHIR');
  });

  it('unifies Jarvis persona across Patient Guide mode with clinical boundaries', () => {
    const thought = processJarvisCognitiveInput('Hello', 'en-IN', 'patient_guide');
    expect(thought.detectedIntent).toBe('general_conversation');
    expect(thought.spokenResponse).toContain('Jarvis, your clinical guide');
    expect(thought.uiDisplayResponse).toContain('Jarvis');
  });
});
