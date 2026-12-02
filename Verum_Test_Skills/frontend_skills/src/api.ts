import type {
    AnswerResponse,
    CatalogResponse,
    LevelApi,
    ReportResponse,
    StartInterviewResponse,
} from "./types";

const BASE = import.meta.env.VITE_API_URL || "https://api.verumskills.ru";

const TOKEN_KEY = "verum_token";

export class ApiError extends Error {
    constructor(
        public status: number,
        message: string,
        public body?: unknown,
    ) {
        super(message);
        this.name = "ApiError";
    }
}

function authHeaders(): Record<string, string> {
    const token = localStorage.getItem(TOKEN_KEY);
    return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    let res: Response;
    try {
        res = await fetch(`${BASE}${path}`, {
            ...init,
            headers: {
                Accept: "application/json",
                ...(init?.body ? { "Content-Type": "application/json" } : {}),
                ...authHeaders(),
                ...(init?.headers ?? {}),
            },
        });
    } catch (e) {
        throw new ApiError(0, `Сеть недоступна: ${(e as Error).message}`);
    }
    if (!res.ok) {
        let body: unknown = undefined;
        try { body = await res.json(); } catch {}
        const message =
            typeof body === "object" && body && "detail" in body
                ? String((body as { detail: unknown }).detail)
                : `${res.status} ${res.statusText}`;
        throw new ApiError(res.status, message, body);
    }
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
}

export const api = {
    catalog: () => request<CatalogResponse>("/api/catalog"),

    startInterview: (level: LevelApi, stack_id: string, language_ids: string[], library_id?: string, job_id?: string | null) => {
         // Подхватываем ID вакансии: явный параметр > localStorage
         const jobId = job_id ?? localStorage.getItem("verum_test_job_id");
         return request<StartInterviewResponse>("/api/interview/start", {
             method: "POST",
             body: JSON.stringify({ level, stack_id, language_ids, library_id, job_id: jobId || null }),
         });
     },

    answer: (interview_id: string, answer: string, seconds_spent: number) =>
        request<AnswerResponse>("/api/interview/answer", {
            method: "POST",
            body: JSON.stringify({ interview_id, answer, seconds_spent }),
        }),

    report: (interview_id: string) =>
        request<ReportResponse>(
            `/api/interview/${encodeURIComponent(interview_id)}/report`,
        ),

    saveSkills: (report: ReportResponse & { interview_id?: string; rejected?: boolean; job_id?: string | null }) => {
        return request<{ status: string }>("/api/auth/skills", {
            method: "POST",
            body: JSON.stringify({
                interview_id: report.interview_id,
                final_grade: report.final_grade ?? "Reject",
                total_score_100: report.total_score_100 ?? 0,
                stack_id: report.stack_id,
                language_id: report.language_id,
                summary: report.summary,
                stages: report.stages,
                strengths: report.strengths,
                gaps: report.gaps,
                recommendation: report.recommendation,
                competency_architecture: report.competency_architecture,
                competency_code_understanding: report.competency_code_understanding,
                competency_prompting: report.competency_prompting,
                competency_adaptability: report.competency_adaptability,
                competency_soft_skills: report.competency_soft_skills,
                skill_comments: report.skill_comments,
             top_strengths: report.top_strengths,
             top_gaps: report.top_gaps,
             ai_resume: report.ai_resume,
             rejected: !!report.rejected,
                job_id: report.job_id || localStorage.getItem("verum_test_job_id") || null,
            }),
        });
    },
};
