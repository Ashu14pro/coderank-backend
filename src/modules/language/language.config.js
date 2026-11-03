const languages = {
  python: {
    id: "python",
    label: "Python 3",
    image: "python:3.11-alpine",
    fileName: "main.py",
    command: ["python", "main.py"],
    localCommand: ["python", "main.py"],
    sandboxCommand: ["python3", "main.py"],
    extension: ".py",
    starterCode:
      's = input().strip()\ni, j = 0, len(s) - 1\nis_palindrome = True\n\nwhile i < j:\n    if s[i] != s[j]:\n        is_palindrome = False\n        break\n    i += 1\n    j -= 1\n\nprint("Yes" if is_palindrome else "No")\n',
  },
  javascript: {
    id: "javascript",
    label: "JavaScript",
    image: "node:20-alpine",
    fileName: "main.js",
    command: ["node", "main.js"],
    localCommand: ["node", "main.js"],
    sandboxCommand: ["node", "main.js"],
    extension: ".js",
    starterCode:
      'const fs = require("fs");\nconst s = fs.readFileSync(0, "utf8").trim();\nlet i = 0;\nlet j = s.length - 1;\nlet isPalindrome = true;\n\nwhile (i < j) {\n  if (s[i] !== s[j]) {\n    isPalindrome = false;\n    break;\n  }\n  i++;\n  j--;\n}\n\nconsole.log(isPalindrome ? "Yes" : "No");\n',
  },
  cpp: {
    id: "cpp",
    label: "C++ 17",
    image: "gcc:13",
    fileName: "main.cpp",
    command: ["sh", "-lc", "g++ main.cpp -std=c++17 -O2 -o main && ./main"],
    localCommand:
      process.platform === "win32"
        ? [".\\main.exe"]
        : ["sh", "-lc", "g++ main.cpp -std=c++17 -O2 -o main && ./main"],
    localBuildCommand:
      process.platform === "win32"
        ? ["g++", "main.cpp", "-std=c++17", "-O2", "-o", "main.exe"]
        : null,
    sandboxBuildCommand: ["g++", "main.cpp", "-std=c++17", "-O2", "-o", "main"],
    sandboxCommand: ["./main"],
    extension: ".cpp",
    starterCode:
      '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    string s;\n    cin >> s;\n\n    int i = 0, j = (int)s.size() - 1;\n    bool isPalindrome = true;\n\n    while (i < j) {\n        if (s[i] != s[j]) {\n            isPalindrome = false;\n            break;\n        }\n        i++;\n        j--;\n    }\n\n    cout << (isPalindrome ? "Yes" : "No");\n    return 0;\n}\n',
  },
};

function getLanguage(languageId) {
  return languages[languageId];
}

function listLanguages() {
  return Object.values(languages).map(({ id, label, extension, starterCode }) => ({
    id,
    label,
    extension,
    starterCode,
  }));
}

module.exports = {
  languages,
  getLanguage,
  listLanguages,
};
