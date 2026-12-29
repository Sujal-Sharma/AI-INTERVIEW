import Groq from "groq-sdk";
import {getRandomInterviewCover} from "@/lib/utils";
import {db} from "@/firebase/admin";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export interface InterviewDetails {
    type: string;
    role: string;
    level: string;
    techstack: string;
    amount: number;
    userid: string;
}

export async function createInterview({ type, role, level, techstack, amount, userid }: InterviewDetails) {
    const completion = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
            {
                role: "user",
                content: `Prepare questions for a job interview.
        The job role is ${role}.
        The job experience level is ${level}.
        The tech stack used in the job is: ${techstack}.
        The focus between behavioural and technical questions should lean towards: ${type}.
        The amount of questions required is: ${amount}.
        Please return only the questions, without any additional text.
        The questions are going to be read by a voice assistant so do not use "/" or "*" or any other special characters which might break the voice assistant.
        Return the questions formatted like this:
        ["Question 1", "Question 2", "Question 3"]
        Thank you!`
            }
        ]
    });

    const questions = completion.choices[0]?.message?.content || "[]";

    await db.collection("interviews").add({
        role,
        type,
        level,
        techstack: techstack.split(',').map((tech) => tech.trim()),
        questions: JSON.parse(questions),
        userId: userid,
        finalized: true,
        coverImage: getRandomInterviewCover(),
        createdAt: new Date().toISOString()
    });
}
