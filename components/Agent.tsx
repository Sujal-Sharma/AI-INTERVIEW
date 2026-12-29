'use client'
import Image from 'next/image'
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { vapi } from "@/lib/vapi.sdk";
import {interviewer, interviewSetup} from "@/constants";
import {createFeedback, generateInterviewFromTranscript} from "@/lib/actions/general.action";
import {toast} from "sonner";

enum CallStatus {
    INACTIVE = "INACTIVE",
    CONNECTING = "CONNECTING",
    ACTIVE = "ACTIVE",
    FINISHED = "FINISHED",
}
interface SavedMessage {
    role: 'user' | 'system' | 'assistant';
    content: string;
}

const Agent = ({ userName, userId, type,interviewId,questions } : AgentProps) => {
    const router = useRouter();
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [callStatus, setCallStatus] = useState<CallStatus>(CallStatus.INACTIVE);
    const [messages, setMessages] = useState<SavedMessage[]>([]);
    const [vapiError, setVapiError] = useState<string | null>(null);
    const hasGenerated = useRef(false);


    useEffect(() => {
        const onCallStart = () => setCallStatus(CallStatus.ACTIVE);
        const onCallEnd = () => setCallStatus(CallStatus.FINISHED);
        const onMessage = (message: Message) => {
            if (message.type === 'transcript' && message.transcriptType === 'final') {
                const newMessage = { role: message.role, content: message.transcript }
                setMessages((prev) => [...prev, newMessage]);
            }
        };
        const onSpeechStart = () => setIsSpeaking(true);
        const onSpeechEnd = () => setIsSpeaking(false);
        const onError = (error: Error) => {
            // Vapi reports the assistant hanging up as an error; call-end handles it.
            if (JSON.stringify(error)?.includes("Meeting has ended")) return;
            console.log('Vapi error', error);
            const msg = typeof error?.message === "string" ? error.message.toLowerCase() : "";
            if (msg.includes("credit") || msg.includes("limit") || msg.includes("quota") || msg.includes("billing") || msg.includes("insufficient")) {
                setVapiError("Voice interviews are temporarily unavailable — service credits have been exhausted. Please try again later.");
            } else if (msg.includes("permission") || msg.includes("microphone") || msg.includes("media")) {
                setVapiError("Microphone access was denied. Please allow microphone permissions and try again.");
            } else if (msg.includes("network") || msg.includes("connection") || msg.includes("websocket")) {
                setVapiError("Connection lost. Please check your internet and try again.");
            } else {
                setVapiError("Something went wrong with the voice call. Please try again.");
            }
            setCallStatus(CallStatus.INACTIVE);
        };

        vapi.on('call-start', onCallStart);
        vapi.on('call-end', onCallEnd);
        vapi.on('message', onMessage);
        vapi.on('speech-start', onSpeechStart);
        vapi.on('speech-end', onSpeechEnd);
        vapi.on('error', onError);

        return () => {
            vapi.off('call-start', onCallStart);
            vapi.off('call-end', onCallEnd);
            vapi.off('message', onMessage);
            vapi.off('speech-start', onSpeechStart);
            vapi.off('speech-end', onSpeechEnd);
            vapi.off('error', onError);
        };
    }, []);

    const handleGenerateFeedback = useCallback(async (messages: SavedMessage[]) => {
        if (!interviewId || !userId) {
            toast.error('Missing interview or user info. Cannot save feedback.');
            router.push('/');
            return;
        }
        const {success, feedbackId: id } = await createFeedback({
            interviewId,
            userId,
            transcript: messages
        });
        if(success && id){
            router.push(`/interview/${interviewId}/feedback`);
        }else{
            toast.error('Failed to save feedback. Please try again.');
            router.push('/');
        }
    }, [interviewId, userId, router]);

    const handleGenerateInterview = useCallback(async (messages: SavedMessage[]) => {
        if (hasGenerated.current) return;
        hasGenerated.current = true;

        toast.loading('Creating your interview...', { id: 'generate' });
        const {success, message} = await generateInterviewFromTranscript(messages);
        if (success) {
            toast.success(message, { id: 'generate' });
            router.push('/');
        } else {
            toast.error(message, { id: 'generate' });
            setMessages([]);
            setCallStatus(CallStatus.INACTIVE);
        }
    }, [router]);

    useEffect(() => {
        if(callStatus === CallStatus.FINISHED) {
            if(type === 'generate') {
                handleGenerateInterview(messages);
            }else{
                handleGenerateFeedback(messages);
            }
        }
    }, [messages, callStatus, type, router, handleGenerateFeedback, handleGenerateInterview]);

    const handleCall = async () => {
        setCallStatus(CallStatus.CONNECTING);
        setVapiError(null);
        try {
            if (type === "generate") {
                hasGenerated.current = false;
                setMessages([]);
                await vapi.start(interviewSetup, {
                    variableValues: {
                        username: userName,
                    },
                });
            } else {
                let formattedQuestions = "";
                if (questions) {
                    formattedQuestions = questions
                        .map((question) => `- ${question}`)
                        .join("\n");
                }
                await vapi.start(interviewer, {
                    variableValues: {
                        questions: formattedQuestions,
                    },
                });
            }
        } catch (err: unknown) {
            console.log('Vapi start error', err);
            const msg = err instanceof Error ? err.message.toLowerCase() : "";
            if (msg.includes("credit") || msg.includes("limit") || msg.includes("quota") || msg.includes("billing") || msg.includes("insufficient")) {
                setVapiError("Voice interviews are temporarily unavailable — service credits have been exhausted. Please try again later.");
            } else if (msg.includes("permission") || msg.includes("microphone") || msg.includes("media")) {
                setVapiError("Microphone access was denied. Please allow microphone permissions and try again.");
            } else {
                setVapiError("Failed to start the voice call. Please check your connection and try again.");
            }
            setCallStatus(CallStatus.INACTIVE);
        }
    };
    const handleDisconnect = async () => {
        setCallStatus(CallStatus.FINISHED);
        vapi.stop();
    }

    const latestMessage = messages[messages.length - 1]?.content;
    const isCallInactiveOrFinished = callStatus === CallStatus.INACTIVE || callStatus === CallStatus.FINISHED;

    return (
        <>
            <div className="call-view">
                <div className="card-interviewer">
                    <div className="avatar">
                        <Image src="/ai-avatar.png" alt="vapi" width={65} height={54} className="object-cover" />
                        {isSpeaking && <span className="animate-speak" />}
                    </div>
                    <h3>AI Interviewer</h3>
                </div>
                <div className="card-border">
                    <div className="card-content">
                        <Image src="/user-avatar.png" alt="user avatar" width={540} height={540} className="rounded-full object-cover size-[120px]" />
                        <h3>{userName}</h3>
                    </div>
                </div>
            </div>
            {messages.length > 0 && (
                <div className="transcript-border">
                    <div className="transcript">
                        <p key={latestMessage} className={cn('transition-opacity duration-500 opacity-0','animate-fadeIn opacity-100')}>
                            {latestMessage}
                        </p>
                    </div>
                </div>
            )}
            {vapiError && (
                <div className="w-full max-w-md mx-auto flex items-start gap-3 bg-destructive-100/10 border border-destructive-100/30 rounded-2xl px-5 py-4">
                    <span className="text-destructive-100 text-lg shrink-0">⚠</span>
                    <p className="text-sm text-destructive-100 leading-relaxed">{vapiError}</p>
                </div>
            )}
            <div className="w-full flex justify-center">
                {callStatus !== CallStatus.ACTIVE ? (
                    <button className="relative btn-call" onClick={handleCall} disabled={callStatus === CallStatus.CONNECTING}>
                        <span
                            className={cn(
                                "absolute animate-ping rounded-full opacity-75",
                                 callStatus !== CallStatus.CONNECTING && "hidden"
                            )}
                        />
                        <span>
                            {isCallInactiveOrFinished ? 'Call' : '. . .'}
                        </span>
                    </button>
                ) : (
                    <button className="btn-disconnect" onClick={handleDisconnect}>
                        End
                    </button>
                )}
            </div>
        </>
    )
}
export default Agent
