---
name: ctf-solver
description: Methodology for solving Capture The Flag (CTF) challenges across web, crypto, reverse engineering, forensics, and pwn categories. Educational and competitive use only.
tags: [security, ctf, hacking, education, challenges]
source: "Original AETHER skill based on public CTF methodologies and OWASP testing guide"
version: "1.0.0"
tools: "static review, OWASP/CWE references, structured reporting"
permissions: "read-only review and advisory guidance; active testing only with explicit written scope"
compatible_features: "chat, code review, secure coding guidance"
restrictions: "own applications, authorized systems, or legal bug bounty scope only; no unauthorized scanning, credential theft, or destructive actions"
---

# CTF Challenge Solver

## Safety Constraints
- CTF challenges are isolated, legal environments designed for learning.
- Only solve challenges in authorized CTF platforms or local labs.
- Never use CTF techniques against real systems without authorization.
- Skills learned here should be applied only to authorized targets.

## When to Use
- User is participating in a CTF competition
- User has a CTF challenge to solve
- User is practicing in a legal lab environment (HackTheBox, TryHackMe, etc.)
- User asks "how do I solve this CTF challenge?"

## Categories and Approach

### Web
- Check source code (View Source, DevTools)
- Test for SQLi, XSS, SSRF, LFI/RFI
- Check cookies, headers, JWTs
- Look for hidden endpoints, robots.txt, sitemap
- Test authentication bypass
- Check for IDOR, path traversal

### Cryptography
- Identify cipher type (Caesar, Vigenere, RSA, AES, etc.)
- Check for weak keys, small primes, common moduli
- Use tools: CyberChef, hashcat, John the Ripper
- Look for encoding (base64, hex, URL encoding)
- Check for known plaintext attacks

### Reverse Engineering
- Use Ghidra, IDA, or radare2
- Check strings, symbols, and imports
- Look for hardcoded keys or passwords
- Trace execution flow
- Check for anti-debugging techniques

### Forensics
- Analyze file headers and metadata (exiftool)
- Check for steganography (steghide, zsteg)
- Recover deleted files
- Analyze network captures (Wireshark)
- Check for hidden data in images/audio

### Pwn (Binary Exploitation)
- Check for buffer overflows, format strings
- Use checksec to identify protections (NX, ASLR, canary, PIE)
- Use gdb/pwndbg for debugging
- Craft ROP chains if needed
- Understand the binary's behavior first

### OSINT
- Search public information about the target
- Check social media, DNS, WHOIS
- Look for leaked data in public repos

## General Approach
1. **Read the challenge description** — hints are often in the text
2. **Identify the category** — web, crypto, RE, forensics, pwn, OSINT
3. **Gather information** — examine all provided files, URLs, hints
4. **Form a hypothesis** — what vulnerability or technique applies?
5. **Test systematically** — try the most likely approach first
6. **Document findings** — keep notes of what works and what doesn't
7. **Ask for hints** — if stuck, use the platform's hint system

## Useful Tools
- CyberChef (encoding/decoding)
- Burp Suite (web testing)
- Ghidra (reverse engineering)
- Wireshark (network analysis)
- hashcat/John (password cracking)
- Python with pwntools (exploit development)
- Steghide, zsteg, exiftool (forensics)