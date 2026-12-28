# Security Policy — Docodo.in

## Reporting a Vulnerability

If you discover a security vulnerability in **Docodo.in**, please **do not** open a public issue or disclose it publicly.

Report it privately via GitHub Security Advisories or email `ameyakshirsagar02@gmail.com` with:

- Affected route, API endpoint, or file path
- Minimal reproduction steps or proof of concept
- Potential business or customer data impact

## Security Controls

- **Secrets management:** Never commit `.env` files, Razorpay keys, Supabase service-role keys, or NextAuth secrets.
- **Dependency monitoring:** Automated weekly Dependabot checks cover `frontend/` (`npm`), root Python (`pip`), and `github-actions` (including `next-auth` beta updates).
- **CI verification:** Automated test suites and lint checks run via `.github/workflows/`.
- **Supported version:** Only the active production branch (`main`) receives security fixes.
