import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const geminiApiKey = process.env.GEMINI_API_KEY;

export async function POST(request: Request) {
  try {
    const { postId, accessToken } = await request.json();

    if (!postId || !accessToken) {
      return NextResponse.json(
        { error: 'Missing postId or accessToken' },
        { status: 400 }
      );
    }

    if (!geminiApiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured on the server. Please add it to your environment variables.' },
        { status: 500 }
      );
    }

    // Initialize Supabase Client
    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    // Verify User Access Token
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized: Invalid access token' },
        { status: 401 }
      );
    }

    // Fetch the post to verify ownership
    const { data: post, error: postError } = await supabase
      .from('posts')
      .select('*')
      .eq('id', postId)
      .single();

    if (postError || !post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 }
      );
    }

    // Only the owner can analyze their post
    if (post.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Forbidden: You do not own this post' },
        { status: 403 }
      );
    }

    // Fetch comments/feedback for the post
    const { data: comments, error: commentsError } = await supabase
      .from('comments')
      .select('body, created_at')
      .eq('post_id', postId);

    // Fetch ratings for the post
    const { data: ratings, error: ratingsError } = await supabase
      .from('ratings')
      .select('score')
      .eq('post_id', postId);

    const ratingsCount = ratings?.length || 0;
    const commentsCount = comments?.length || 0;

    // Check if there is enough data
    if (ratingsCount === 0 && commentsCount === 0) {
      return NextResponse.json(
        { error: 'No feedback yet. Collect some ratings or comments first to analyze sentiment.' },
        { status: 400 }
      );
    }

    // Construct prompting criteria
    const avgScore = post.avg_rating || 0;
    const prompt = `
You are an expert sentiment analyzer and content strategist. 
Analyze the ratings and feedback comments for the following post and generate a detailed report:

Post Title: "${post.title}"
Post Description: "${post.description || ''}"
Post Niche: "${post.niche}"

Ratings Data:
- Total Ratings: ${ratingsCount}
- Average Rating Score: ${avgScore.toFixed(1)} / 5
- Individual rating scores: ${ratings?.map(r => r.score).join(', ') || 'None'}

Comments/Feedback:
${commentsCount > 0 ? comments?.map(c => `- "${c.body}"`).join('\n') : 'No written feedback comments.'}

Based on this data, provide a structured sentiment analysis. Respond in JSON matching this schema:
{
  "sentiment": "positive" | "mixed" | "critical",
  "summary": string, // A concise, engaging 2-3 sentence summary of how the post is received.
  "positives": string[], // 2-3 specific bullet points highlighting what people loved (e.g. details from comments or good rating trends).
  "negatives": string[], // 2-3 specific bullet points highlighting constructive critiques or mixed/negative reactions. If there are none, mention what could be improved or what comments pointed out.
  "recommendations": string[] // 2-3 actionable advice items for the creator to iterate or make their next upload better.
}
`;

    // Call Gemini API
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`;
    const geminiResponse = await fetch(geminiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              sentiment: { type: 'STRING', enum: ['positive', 'mixed', 'critical'], description: 'Overall sentiment rating' },
              summary: { type: 'STRING', description: 'Concise summary of user feedback' },
              positives: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Positive feedback highlights' },
              negatives: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Constructive critique or negative points' },
              recommendations: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Actionable recommendations' }
            },
            required: ['sentiment', 'summary', 'positives', 'negatives', 'recommendations']
          }
        }
      })
    });

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text();
      console.error('Gemini API Error:', errorText);
      return NextResponse.json(
        { error: 'Failed to communicate with Gemini API' },
        { status: 502 }
      );
    }

    const result = await geminiResponse.json();
    const responseText = result.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!responseText) {
      return NextResponse.json(
        { error: 'Empty response received from Gemini' },
        { status: 500 }
      );
    }

    let parsedAnalysis;
    try {
      let cleanText = responseText.trim();
      if (cleanText.startsWith('```json')) {
        cleanText = cleanText.substring(7);
      }
      if (cleanText.startsWith('```')) {
        cleanText = cleanText.substring(3);
      }
      if (cleanText.endsWith('```')) {
        cleanText = cleanText.substring(0, cleanText.length - 3);
      }
      cleanText = cleanText.trim();
      parsedAnalysis = JSON.parse(cleanText);
    } catch (parseErr) {
      console.error('Failed to parse Gemini response as JSON. Raw response:', responseText);
      return NextResponse.json(
        { error: 'Invalid JSON returned from Gemini AI model.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ analysis: parsedAnalysis });
  } catch (err: any) {
    console.error('API Error:', err);
    return NextResponse.json(
      { error: err.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
