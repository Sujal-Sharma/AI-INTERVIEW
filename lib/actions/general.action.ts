'use server'
import {db} from "@/firebase/admin";
import Groq from "groq-sdk";
import {feedbackSchema} from "@/constants";
import {z} from "zod";
import {createInterview} from "@/lib/interview";
import {getCurrentUser} from "@/lib/actions/auth.action";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function getInterviewsByUserId(userId: string): Promise<Interview[] | null>{
    try {
        const interviews = await db
            .collection('interviews')
            .where('userId', '==', userId)
            .get();

        return interviews.docs
            .map((doc) => ({ id: doc.id, ...doc.data() }) as Interview)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch {
        return [];
    }
}

export async function getLatestInterviews(params: GetLatestInterviewsParams): Promise<Interview[] | null>{
    const { userId, limit = 20 } = params;
    try {
        const interviews = await db
            .collection('interviews')
            .where('finalized', '==', true)
            .limit(50)
            .get();

        return interviews.docs
            .map((doc) => ({ id: doc.id, ...doc.data() }) as Interview)
            .filter((i) => i.userId !== userId)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, limit);
    } catch {
        return [];
    }
}

export async function getInterviewById(id: string): Promise<Interview | null>{
    const interview = await db
        .collection('interviews')
        .doc(id)
        .get();

    if (!interview.exists) return null;

    return { id: interview.id, ...interview.data() } as Interview;
}

const interviewDetailsSchema = z.object({
    role: z.string().min(1),
    level: z.string().min(1),
    techstack: z.string().min(1),
    type: z.string().min(1),
    amount: z.coerce.number().int().min(1).max(20),
});

export async function generateInterviewFromTranscript(transcript: { role: string; content: string }[]) {
    try {
        const user = await getCurrentUser();
        if (!user) return { success: false, message: 'Please sign in to create an interview.' };

        const completion = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [
                {
                    role: "user",
                    content: `Below is a voice conversation in which a candidate describes the mock interview they want.

${transcript.map((s) => `- ${s.role}: ${s.content}`).join("\n")}

Return ONLY a JSON object with these keys:
"role": the job role,
"level": the experience level,
"techstack": a comma separated string of technologies,
"type": one of "Technical", "Behavioral" or "Mixed",
"amount": the number of questions.
Use null for anything the candidate did not say.`,
                },
            ],
            temperature: 0,
            response_format: { type: "json_object" },
        });

        const details = interviewDetailsSchema.safeParse(
            JSON.parse(completion.choices[0]?.message?.content || "{}")
        );
        if (!details.success) {
            return { success: false, message: 'Some details were missing. Please start the call again and answer every question.' };
        }

        await createInterview({ ...details.data, userid: user.id });
        return { success: true, message: 'Your interview is ready.' };
    } catch (error: unknown) {
        console.error("Error generating interview:", error);
        return { success: false, message: 'Failed to create the interview. Please try again.' };
    }
}

export async function createFeedback(params: CreateFeedbackParams) {
    const { interviewId, userId, transcript, feedbackId } = params;

    try {
        const formattedTranscript = transcript
            .map(
                (sentence: { role: string; content: string }) =>
                    `- ${sentence.role}: ${sentence.content}\n`
            )
            .join("");

        const completion = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [
                {
                    role: "system",
                    content: "You are a professional interviewer analyzing a mock interview. Your task is to evaluate the candidate based on structured categories. Return ONLY valid JSON matching the exact schema provided, with no extra text.",
                },
                {
                    role: "user",
                    content: `You are an AI interviewer analyzing a mock interview. Evaluate the candidate based on structured categories. Be thorough and detailed. Don't be lenient — point out mistakes and areas for improvement.

Transcript:
${formattedTranscript}

Score the candidate from 0 to 100 in these exact categories:
- Communication Skills: Clarity, articulation, structured responses.
- Technical Knowledge: Understanding of key concepts for the role.
- Problem Solving: Ability to analyze problems and propose solutions.
- Cultural Fit: Alignment with company values and job role.
- Confidence and Clarity: Confidence in responses, engagement, and clarity.

Return ONLY a JSON object in this exact format, no other text:
{
  "totalScore": <number 0-100>,
  "categoryScores": [
    {"name": "Communication Skills", "score": <number>, "comment": "<string>"},
    {"name": "Technical Knowledge", "score": <number>, "comment": "<string>"},
    {"name": "Problem Solving", "score": <number>, "comment": "<string>"},
    {"name": "Cultural Fit", "score": <number>, "comment": "<string>"},
    {"name": "Confidence and Clarity", "score": <number>, "comment": "<string>"}
  ],
  "strengths": ["<string>", ...],
  "areasForImprovement": ["<string>", ...],
  "finalAssessment": "<string>"
}`,
                },
            ],
            temperature: 0.7,
            response_format: { type: "json_object" },
        });

        const raw = completion.choices[0]?.message?.content || "{}";
        const parsed = JSON.parse(raw);

        const object = feedbackSchema.parse(parsed) as z.infer<typeof feedbackSchema>;

        const feedback = {
            interviewId: interviewId,
            userId: userId,
            totalScore: object.totalScore,
            categoryScores: object.categoryScores,
            strengths: object.strengths,
            areasForImprovement: object.areasForImprovement,
            finalAssessment: object.finalAssessment,
            createdAt: new Date().toISOString(),
        };

        let feedbackRef;

        if (feedbackId) {
            feedbackRef = db.collection("feedback").doc(feedbackId);
        } else {
            feedbackRef = db.collection("feedback").doc();
        }

        await feedbackRef.set(feedback);

        return { success: true, feedbackId: feedbackRef.id };
    } catch (error: unknown) {
        console.error("Error saving feedback:", error);
        return { success: false };
    }
}

export async function generateStudyPlan(params: { weakAreas: string[]; role: string }) {
    const { weakAreas, role } = params;
    try {
        const completion = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [
                {
                    role: "system",
                    content: "You are a career coach. Generate concise, actionable study plans. Always respond with valid JSON only.",
                },
                {
                    role: "user",
                    content: `Generate a 7-day study plan for a ${role} candidate who needs to improve in: ${weakAreas.join(", ")}.

Return ONLY a JSON object:
{
  "plan": [
    { "day": 1, "focus": "<area>", "tasks": ["<task1>", "<task2>", "<task3>"] },
    ...7 days total
  ],
  "resources": ["<resource1>", "<resource2>", "<resource3>"]
}`
                }
            ],
            response_format: { type: "json_object" },
            temperature: 0.7,
        });

        const raw = completion.choices[0]?.message?.content ?? "{}";
        return JSON.parse(raw);
    } catch (error: unknown) {
        console.error("Study plan error:", error);
        return null;
    }
}

export async function getFeedbackHistory(userId: string) {
    try {
        const feedbacks = await db
            .collection('feedback')
            .where('userId', '==', userId)
            .get();

        return feedbacks.docs
            .map((doc) => {
                const data = doc.data();
                return {
                    id: doc.id,
                    totalScore: data.totalScore as number,
                    createdAt: data.createdAt as string,
                    interviewId: data.interviewId as string,
                };
            })
            .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } catch {
        return [];
    }
}

export async function getUserStats(userId: string) {
    const interviews = await db
        .collection('interviews')
        .where('userId', '==', userId)
        .get();

    const feedbacks = await db
        .collection('feedback')
        .where('userId', '==', userId)
        .get();

    const totalInterviews = interviews.size;
    const completedInterviews = feedbacks.size;

    const allFeedbacks = feedbacks.docs.map(doc => doc.data());
    const averageScore = completedInterviews > 0
        ? Math.round(allFeedbacks.reduce((sum, f) => sum + (f.totalScore ?? 0), 0) / completedInterviews)
        : 0;

    const categoryTotals: Record<string, { total: number; count: number }> = {};
    for (const f of allFeedbacks) {
        for (const cat of (f.categoryScores ?? [])) {
            if (!categoryTotals[cat.name]) categoryTotals[cat.name] = { total: 0, count: 0 };
            categoryTotals[cat.name].total += cat.score;
            categoryTotals[cat.name].count += 1;
        }
    }

    const categoryAverages = Object.entries(categoryTotals).map(([name, { total, count }]) => ({
        name,
        average: Math.round(total / count),
    })).sort((a, b) => b.average - a.average);

    const strongest = categoryAverages[0] ?? null;
    const weakest = categoryAverages[categoryAverages.length - 1] ?? null;

    return { totalInterviews, completedInterviews, averageScore, categoryAverages, strongest, weakest };
}

export async function getFeedbackByInterviewId(params: GetFeedbackByInterviewIdParams): Promise<Feedback | null>{
    const { interviewId, userId } = params;

    const feedback = await db
        .collection('feedback')
        .where('interviewId', '==', interviewId)
        .where('userId', '==', userId)
        .limit(1)
        .get();

    if(feedback.empty) return null;

    const feedbackDoc = feedback.docs[0];
    return {
        id: feedbackDoc.id, ...feedbackDoc.data()
    } as Feedback;
}
