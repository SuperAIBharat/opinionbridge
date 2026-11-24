import { describe, it, expect } from 'vitest';
import { processJarvisCognitiveInput } from '../ai/jarvisBrain';
import { executeJarvisEvidenceQuery } from '../ai/jarvisLocalInference';

describe('Jarvis Dynamic Varied Responses & Wake-Word Disambiguation', () => {
  it('does NOT intercept clinical question starting with "Jarvis" as a greeting', () => {
    const thought = processJarvisCognitiveInput('Jarvis what is hypertension?', 'en-US');
    expect(thought.detectedIntent).toBe('clinical_condition');
    expect(thought.spokenResponse).toContain('130 over 80');
    expect(thought.spokenResponse).not.toContain('Hello! I am Jarvis, your clinical guide');
  });

  it('delivers specialized diabetes insights when queried with wake word', () => {
    const thought = processJarvisCognitiveInput('Hey Jarvis, tell me about diabetes and blood sugar', 'en-US');
    expect(thought.detectedIntent).toBe('clinical_condition');
    expect(thought.spokenResponse).toContain('HbA1c');
    expect(thought.uiDisplayResponse).toContain('Diabetes Mellitus');
  });

  it('delivers ankle swelling & edema insight linking Amlodipine calcium channel blockers', () => {
    const thought = processJarvisCognitiveInput('Why do I have swollen ankles and leg swelling?', 'en-US');
    expect(thought.detectedIntent).toBe('clinical_condition');
    expect(thought.spokenResponse).toContain('Amlodipine');
    expect(thought.uiDisplayResponse).toContain('Amlodipine');
  });

  it('delivers asthma and chronic cough pulmonology guidance', () => {
    const thought = processJarvisCognitiveInput('Jarvis, I have persistent wheezing and chronic cough', 'en-US');
    expect(thought.detectedIntent).toBe('clinical_condition');
    expect(thought.spokenResponse).toContain('Pulmonologist');
    expect(thought.uiDisplayResponse).toContain('Spirometry');
  });

  it('delivers cholesterol and LDL plaque stabilization education', () => {
    const thought = processJarvisCognitiveInput('What is cholesterol and how to lower LDL?', 'en-US');
    expect(thought.detectedIntent).toBe('clinical_condition');
    expect(thought.spokenResponse).toContain('LDL');
    expect(thought.spokenResponse).toContain('Atorvastatin');
  });

  it('delivers GERD and acid reflux lifestyle advice', () => {
    const thought = processJarvisCognitiveInput('Jarvis what helps with acid reflux and heartburn?', 'en-US');
    expect(['everyday_wellness', 'clinical_condition']).toContain(thought.detectedIntent);
    expect(thought.spokenResponse.length).toBeGreaterThan(20);
  });

  it('answers audio check-in accurately without returning medication boilerplate', () => {
    const thought = processJarvisCognitiveInput('Can you hear me?', 'en-US');
    expect(thought.spokenResponse).toContain('hear you loud and clear');
    expect(thought.spokenResponse).not.toContain('Metoprolol');
  });

  it('answers consultation notes summary query accurately', () => {
    const thought = processJarvisCognitiveInput('Jarvis compare Note A and Note B', 'en-US');
    expect(thought.detectedIntent).toBe('note_comparison_summary');
    expect(thought.spokenResponse).toContain('Dr. Sarah Chen');
    expect(thought.spokenResponse).toContain('Dr. Robert Vance');
  });

  it('proves responses across 6 distinct queries are unique and non-repetitive', () => {
    const queries = [
      'What is hypertension?',
      'Tell me about diabetes',
      'Which doctor should I see for knee pain?',
      'Can you hear me?',
      'Explain Metoprolol',
      'What is cholesterol?',
    ];

    const responses = queries.map((q) => processJarvisCognitiveInput(q, 'en-US').spokenResponse);

    // Every single query must produce a completely unique response
    const uniqueResponses = new Set(responses);
    expect(uniqueResponses.size).toBe(queries.length);
  });

  it('executeJarvisEvidenceQuery mock dynamically responds to topic instead of static string', async () => {
    const result1 = await executeJarvisEvidenceQuery(
      'What is hypertension?',
      { sessionType: 'precomputed_walkthrough' },
      'precomputed_walkthrough'
    );
    expect(result1.directAnswer).toContain('130 over 80');

    const result2 = await executeJarvisEvidenceQuery(
      'Can you hear me?',
      { sessionType: 'precomputed_walkthrough' },
      'precomputed_walkthrough'
    );
    expect(result2.directAnswer).toContain('hear you loud and clear');

    // Both results must be completely distinct
    expect(result1.directAnswer).not.toBe(result2.directAnswer);
  });
});
