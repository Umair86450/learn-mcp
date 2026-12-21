# Step 00 notes: Are You Ready? Readiness Check

Route: On my own
Hours: in class 0 · at home 1 · total 1

## Tool versions

| Tool | Version |
| --- | --- |
| node | v26.3.0 (the step asks for Node 24 LTS 24.22.1 or later, so I may switch to 24 if a later step needs it) |
| npm | 11.16.0 |
| git | 2.50.1 |
| cf | 1.2.0 |

## Results of the seven checks

| Check | Passed? | What I read |
| --- | --- | --- |
| 1. Git and GitHub | Done at commit time (diff, commit, tag, push in GitHub Desktop) | n/a |
| 2. The terminal | Passed. `export` sets a variable only in that terminal window, so a new window prints nothing | n/a |
| 3. Reading TypeScript | Passed on the second try. I first mixed up `await` with webhooks and polling | 14.8 "What does await do?", 14.7 status codes |
| 4. HTTP, JSON and APIs | Passed on the second try. I first said 403 for a missing repo, but it is 404. The Bearer header carries my identity (the token), and the server decides the permission | 14.7 status codes, "Where does the key go?" |
| 5. SQL basics | Passed on the second try. The query returns one row (Karachi Foods, 500) because WHERE filters first, then GROUP BY and SUM. `customers.id` is the primary key and `orders.customer_id` is the foreign key | 19.3 JOIN and GROUP BY |
| 6. Keeping secrets safe | Passed. Local secrets go in `.dev.vars` (git-ignored), production uses `cf workers secrets update NEON_URL`, and a leaked key is rotated first | 14.7, field guide F0 |
| 7. Working with Claude in a Claude project | Passed using the Code tab fallback. I started the `build-mcp-server` skill myself and learned that a remote HTTP server fits Claude and ChatGPT | 12.8 Code tab practice, 16.1 |

## Reflection

- What I learned: HTTP status codes. 200 means the request worked, 401 means the server does not know who I am (not signed in), 403 means I am known but have no permission. For SQL, I learned how a JOIN uses the foreign key to match rows, and why the query gave 500 (WHERE filters first, then GROUP BY and SUM). For secrets, I learned to keep them in a git-ignored file, and if one leaks, to revoke it first and then remove it from git.
- What was hard, and how I got past it: TypeScript syntax was hard, and I still do not fully understand it. I understood how the code checks user input with a schema (a decimal like 2.5 is rejected because the quantity must be a positive whole number). I also could not remember 404 (not found). Claude explained the function step by step, then I answered the questions again.
- What I will learn next on my own: Practise reading TypeScript syntax in small pieces, and learn the status codes (especially 404 and 403) until I remember them without help.
