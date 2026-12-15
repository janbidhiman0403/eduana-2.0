import { GoogleGenAI, ThinkingLevel } from '@google/genai';

function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function generateGroundedStudyNote(params: {
  mode: 'explain' | 'summarize';
  resourceTitle: string;
  topicName: string;
  bandName: string;
  resourceContent: string;
  question?: string;
}): Promise<string> {
  const ai = getClient();
  if (!ai) {
    throw new Error(
      'Study companion explanations require GEMINI_API_KEY to be configured in Settings > Secrets.'
    );
  }

  const isYoungerLearner =
    params.bandName.toLowerCase().includes('early') ||
    params.bandName.toLowerCase().includes('foundation');

  const toneInstruction = isYoungerLearner
    ? 'Use gentle, concrete everyday language suitable for a young school learner, with short clear sentences.'
    : 'Use clear, respectful, structured teaching language suitable for a student revising this subject.';

  const systemInstruction = [
    'You are a careful classroom tutor helping a student understand one specific approved study lesson.',
    toneInstruction,
    'Only use concepts supported by the provided lesson text and standard textbook definitions directly related to this topic.',
    'Do not use emojis, marketing fluff, robotic greetings, or self-referential remarks about being a model.',
    'Never offer medical, psychological, or diagnostic advice.',
    'Keep your answer concise (under 180 words) with clear steps or bullet points when helpful.',
  ].join(' ');

  const userPrompt =
    params.mode === 'summarize'
      ? `Lesson Title: ${params.resourceTitle}\nTopic: ${params.topicName}\n\nLesson Text:\n${params.resourceContent}\n\nWrite a concise 3-4 bullet revision summary of the core takeaways from this lesson.`
      : `Lesson Title: ${params.resourceTitle}\nTopic: ${params.topicName}\n\nLesson Text:\n${params.resourceContent}\n\nStudent Question: ${params.question || 'Explain the main idea simply.'}\n\nAnswer the student's question directly using the lesson above.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: userPrompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('No explanation text was returned. Please try rephrasing your question.');
  }
  return text;
}
