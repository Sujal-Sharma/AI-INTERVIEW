import {createInterview} from "@/lib/interview";

export async function GET(){
    return Response.json({ success: true, data: 'THANK YOU'}, {status:200});
}

export async function POST(request: Request){
    try{
        await createInterview(await request.json());
        return Response.json({ success: true}, {status: 200});
    }catch(error: unknown){
        console.error(error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return Response.json({success: false, error: errorMessage},{status:500});
    }
}
