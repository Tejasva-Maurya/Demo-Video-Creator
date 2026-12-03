"""Seed Hirestead's sandbox database with FICTIONAL demo data, via Hirestead's own services.

Every company, person and job here is invented for the demo video.
Writes only to <workspace>/sandbox/hirestead-data. Stop the running Hirestead first (it holds a lock).

Run (from the workspace):
  PYTHONDONTWRITEBYTECODE=1 /path/to/<tool-repo>/.venv/Scripts/python.exe tools/seed_hirestead.py
"""

from __future__ import annotations

import shutil
from datetime import UTC, date, datetime, time, timedelta
from pathlib import Path

from hirestead.bootstrap import build_services
from hirestead.config import Settings
from hirestead.core.models import ActivityData, ActivityKind, CompanyData, JobStatus, PortalData

DATA = Path(__file__).resolve().parents[1] / "sandbox" / "hirestead-data"
TODAY = date.today()


def d(days: int) -> str:
    return (TODAY + timedelta(days=days)).isoformat()


def at(days: int, hour: int) -> datetime:
    return datetime.combine(TODAY + timedelta(days=days), time(hour, 0), tzinfo=UTC)


COMPANIES = [
    # name, industry, location, check_every_days, last_checked (days ago)
    ("Northwind Labs", "Developer tools", "Bengaluru", 7, 9),
    ("Bluepeak Analytics", "Data & AI", "Remote", 14, 3),
    ("Orbital Pay", "Fintech", "Pune", 7, 8),
    ("Helix Health", "Healthtech", "Hyderabad", 10, 2),
    ("Lumen Robotics", "Robotics", "Bengaluru", 14, 15),
    ("Cedar Cloud", "Cloud infrastructure", "Remote", 7, 1),
    ("Quanta Retail", "E-commerce", "Gurugram", 21, 5),
    ("Atlas Mobility", "Mobility", "Chennai", 14, 16),
]

JOBS = [
    # company, title, status, work_mode, skills, source, extra
    ("Northwind Labs", "Senior Python Engineer", JobStatus.INTERVIEWING, "hybrid",
     "Python, FastAPI, PostgreSQL, Docker, AWS, Kafka, Terraform, CI/CD, REST APIs", "LinkedIn Jobs",
     {"next_action": "Prepare system-design round", "next_action_on": d(2), "priority": 1, "salary": "₹38–45 LPA"}),
    ("Bluepeak Analytics", "AI Platform Engineer", JobStatus.APPLIED, "remote",
     "Python, LLMs, RAG, Docker, Kubernetes, AWS, SQL", "Company careers page",
     {"next_action": "Follow up with recruiter", "next_action_on": d(0), "priority": 1}),
    ("Orbital Pay", "Backend Engineer – Payments", JobStatus.SCREENING, "onsite",
     "Java, Spring Boot, Kafka, PostgreSQL, Microservices, AWS", "Referral",
     {"next_action": "Send portfolio link to HR", "next_action_on": d(-1), "priority": 2}),
    ("Helix Health", "Full-stack Developer", JobStatus.INTERESTED, "hybrid",
     "React, TypeScript, Node.js, Python, PostgreSQL, Azure", "Indeed",
     {"deadline_on": d(6), "priority": 2}),
    ("Lumen Robotics", "ML Engineer", JobStatus.OFFER, "onsite",
     "Python, PyTorch, Computer Vision, Docker, MLOps", "Wellfound",
     {"next_action": "Review offer letter", "next_action_on": d(4), "priority": 1, "salary": "₹42 LPA"}),
    ("Cedar Cloud", "Site Reliability Engineer", JobStatus.APPLIED, "remote",
     "Kubernetes, Terraform, Go, Prometheus, AWS, Linux", "LinkedIn Jobs", {"priority": 3}),
    ("Quanta Retail", "Data Engineer", JobStatus.REJECTED, "hybrid",
     "Python, Spark, Airflow, SQL, Snowflake", "Naukri", {}),
    ("Atlas Mobility", "Platform Engineer", JobStatus.NO_RESPONSE, "hybrid",
     "Python, Docker, Kubernetes, GCP, CI/CD", "Company careers page", {}),
    ("Northwind Labs", "Developer Advocate – AI", JobStatus.INTERESTED, "remote",
     "Python, LLMs, Technical writing, Public speaking, Docker", "Company careers page", {"priority": 2}),
]

CONTACTS = [
    ("Priya Raman", "Northwind Labs", "Engineering Manager", "connected"),
    ("Daniel Okafor", "Northwind Labs", "Technical Recruiter", "replied"),
    ("Meera Iyer", "Bluepeak Analytics", "Talent Partner", "request_sent"),
    ("Arjun Mehta", "Orbital Pay", "Senior Engineer", "referred"),
    ("Sara Lindqvist", "Lumen Robotics", "Head of ML", "messaged"),
    ("Kabir Shah", "Cedar Cloud", "SRE Lead", "not_contacted"),
]

PORTALS = [
    ("LinkedIn Jobs", "https://www.linkedin.com/jobs", True, 3),
    ("Indeed", "https://www.indeed.com", True, 7),
    ("Wellfound", "https://wellfound.com", True, 7),
    ("Naukri", "https://www.naukri.com", False, 14),
]

PROFILE = {
    "full_name": "Alex Morgan",
    "headline": "Senior Software Engineer · Python, Cloud & Applied AI",
    "summary": "Backend engineer with 7+ years building reliable Python services on AWS. "
    "Recently shipping LLM-powered features: retrieval pipelines, evaluation harnesses and internal AI tools.",
    "email": "alex.morgan@example.com",
    "location": "Bengaluru, India",
    "target_roles": "Senior Python Engineer, AI Platform Engineer",
    "preferred_locations": "Bengaluru, Remote",
}

ENTRIES = [
    {"section": "experience", "title": "Senior Software Engineer", "organisation": "Brightline Systems",
     "start_on": "2022-03-01", "current": True,
     "summary": "Lead engineer for the customer-insights platform.",
     "highlights": "Built a RAG search service over 2M support tickets\nMoved 14 services to containers on AWS ECS\n"
                   "Mentored 4 engineers",
     "skills": "Python, FastAPI, PostgreSQL, Docker, AWS, LLMs, RAG, CI/CD, REST APIs"},
    {"section": "experience", "title": "Software Engineer", "organisation": "Kestrel Commerce",
     "start_on": "2019-06-01", "end_on": "2022-02-28",
     "summary": "Backend for order management and payments.",
     "highlights": "Designed the order-events pipeline\nCut checkout API latency with caching",
     "skills": "Python, Django, PostgreSQL, Redis, Docker, Microservices, SQL"},
    {"section": "experience", "title": "Associate Engineer", "organisation": "Tidewater Software",
     "start_on": "2017-07-01", "end_on": "2019-05-31",
     "skills": "Java, Spring Boot, SQL, Linux"},
    {"section": "project", "title": "Open-source eval toolkit for LLM apps", "start_on": "2024-01-01", "current": True,
     "summary": "Small library for regression-testing prompts.", "skills": "Python, LLMs, Kubernetes"},
    {"section": "education", "title": "B.Tech, Computer Science", "organisation": "State Institute of Technology",
     "start_on": "2013-08-01", "end_on": "2017-06-30"},
    {"section": "certification", "title": "AWS Certified Solutions Architect – Associate",
     "organisation": "Amazon Web Services", "start_on": "2023-05-01"},
    {"section": "learning", "title": "Designing Data-Intensive Applications", "kind": "book", "start_on": "2024-06-01"},
]


def main() -> None:
    if DATA.exists():
        shutil.rmtree(DATA)  # always start from a clean, reproducible demo database
    svc = build_services(Settings(data_dir=DATA), backup=False)

    for name, industry, location, every, ago in COMPANIES:
        company = svc.companies.get_or_create(name)
        svc.companies.update(company.id, CompanyData(
            name=name, industry=industry, location=location, careers_url=f"https://careers.example.com/{name.split()[0].lower()}",
            check_every_days=every, last_checked_on=TODAY - timedelta(days=ago)))

    for name, url, has_account, every in PORTALS:
        svc.portals.create(PortalData(name=name, url=url, has_account=has_account, check_every_days=every,
                                      last_checked_on=TODAY - timedelta(days=every + 1 if name == "LinkedIn Jobs" else 1)))

    jobs = {}
    for company, title, status, mode, skills, source, extra in JOBS:
        fields = {"title": title, "status": status.value, "work_mode": mode, "skills": skills, "source": source,
                  "location": dict((c[0], c[2]) for c in COMPANIES)[company], **extra}
        jobs[title] = svc.jobs.save(fields, company_name=company)

    for name, company, title, outreach in CONTACTS:
        slug = name.lower().replace(" ", "-")
        svc.contacts.save({"name": name, "title": title, "outreach_status": outreach,
                           "linkedin_url": f"https://www.linkedin.com/in/{slug}-demo"}, company_name=company)

    nw = jobs["Senior Python Engineer"]
    svc.activity.log(ActivityData(company_id=nw.company_id, job_id=nw.id, kind=ActivityKind.INTERVIEW,
                                  title="Round 2 – System design", when_at=at(2, 10)))
    svc.activity.log(ActivityData(company_id=nw.company_id, job_id=nw.id, kind=ActivityKind.CALL,
                                  title="Recruiter call – went well", when_at=at(-5, 15)))
    op = jobs["Backend Engineer – Payments"]
    svc.activity.log(ActivityData(company_id=op.company_id, job_id=op.id, kind=ActivityKind.INTERVIEW,
                                  title="HR screening", when_at=at(3, 11)))

    svc.profile.save_basics(PROFILE)
    for entry in ENTRIES:
        svc.profile.save_entry(entry)
    svc.profile.ensure_skills(["Python", "FastAPI", "AWS", "Docker", "PostgreSQL", "LLMs", "RAG", "Kubernetes"])

    match = svc.profile.match(nw)
    print(f"Seeded {len(COMPANIES)} companies, {len(JOBS)} jobs, {len(CONTACTS)} contacts, {len(PORTALS)} portals.")
    print(f"Skill match for '{nw.title}': {match.percent}%  ->  {match}")
    svc.close()


if __name__ == "__main__":
    main()
