// Generates the Tech Stack card images into <site>/img/stack/:
//   <slug>.svg        - the tech logo, centred with padding (replaces the helmet)
//   <slug>-hover.svg  - a dark code card for the hover reveal (replaces the in-car photo)
// Usage: node genstack.js <siteDir>
const fs = require('fs');
const path = require('path');
const LOGOS = path.join(__dirname, 'logos');
const OUT = path.join(process.argv[2], 'img', 'stack');
fs.mkdirSync(OUT, { recursive: true });

const LIME = '#D2FF00', INK = '#F4F4ED', MUTE = '#7E8270', BG = '#16180F', KEY = '#D2FF00', STR = '#F4D9A8', ANN = '#9FD8FF', NUM = '#FFB38A';

// Inner markup + viewBox of a downloaded logo, optionally recoloured.
function logo(file, { tint, recolor } = {}) {
  let s = fs.readFileSync(path.join(LOGOS, file), 'utf8');
  const vb = (s.match(/viewBox="([^"]+)"/) || [])[1] || '0 0 24 24';
  let inner = s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  inner = inner.replace(/<title>[\s\S]*?<\/title>/g, '');
  if (recolor) for (const [a, b] of Object.entries(recolor)) inner = inner.split(a).join(b);
  if (tint) inner = `<g fill="${tint}">${inner}</g>`;
  return { vb, inner };
}
// Hand-drawn icons for things that have no logo
const custom = {
  rest: { vb: '0 0 24 24', inner: `<g fill="none" stroke="${LIME}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4c-2 0-2.5 1-2.5 3v2.2c0 1.3-.7 2-1.8 2.3 1.1.3 1.8 1 1.8 2.3V16c0 2 .5 3 2.5 3"/><path d="M16 4c2 0 2.5 1 2.5 3v2.2c0 1.3.7 2 1.8 2.3-1.1.3-1.8 1-1.8 2.3V16c0 2-.5 3-2.5 3"/><path d="M9.5 9.5h5l-1.6-1.6M14.5 13.5h-5l1.6 1.6"/></g>` },
  sql: { vb: '0 0 24 24', inner: `<g fill="none" stroke="${LIME}" stroke-width="1.6"><ellipse cx="12" cy="5.5" rx="7" ry="2.6"/><path d="M5 5.5v13c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-13"/><path d="M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6"/></g>` },
  micro: { vb: '0 0 24 24', inner: `<g fill="none" stroke="${LIME}" stroke-width="1.5"><path d="M12 8.5v3.5M12 12l-6 4.5M12 12l6 4.5M8.6 18.2h6.8"/></g><g fill="none" stroke="${LIME}" stroke-width="1.6" stroke-linejoin="round"><rect x="9" y="2.5" width="6" height="6" rx="1.4"/><rect x="2.5" y="15.2" width="6" height="6" rx="1.4"/><rect x="15.5" y="15.2" width="6" height="6" rx="1.4"/></g><circle cx="12" cy="12" r="1.6" fill="${LIME}"/>` },
  dsa: { vb: '0 0 24 24', inner: `<g stroke="${LIME}" stroke-width="1.4" fill="none"><path d="M12 5.5 7 11.5M12 5.5l5 6M7 11.5 4.5 17.5M7 11.5l2.5 6M17 11.5l2.5 6"/></g><g fill="${LIME}"><circle cx="12" cy="4.5" r="2.2"/><circle cx="7" cy="11.5" r="2.2"/><circle cx="17" cy="11.5" r="2.2"/><circle cx="4.5" cy="18.5" r="2.2"/><circle cx="9.5" cy="18.5" r="2.2"/><circle cx="19.5" cy="18.5" r="2.2"/></g>` },
};

const W = 412, H = 412;
const nest = (l, x, y, size) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${l.vb}">${l.inner}</svg>`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Tiny highlighter: returns <tspan>s for one line
const KW = new Set('public private protected final static void class return new int long if else while for throws try catch def in import package boolean true false null String List Long var'.split(' '));
function hl(line) {
  const re = /(\/\/.*$|#.*$)|("[^"]*")|(@\w+)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)|(^\$|^mysql>|^ {4}->|^\w+[=-]#|^\[INFO\]|^✔|^→|^●)|([\s\S])/g;
  let out = '', m;
  while ((m = re.exec(line))) {
    const [t, com, str, ann, num, word, prompt] = m;
    let c = null;
    if (com) c = MUTE; else if (str) c = STR; else if (ann) c = ANN; else if (num) c = NUM;
    else if (word && KW.has(word)) c = KEY; else if (prompt) c = LIME;
    out += c ? `<tspan fill="${c}">${esc(t)}</tspan>` : esc(t);
  }
  return out;
}

function base(l) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${nest(l, 116, 116, 180)}</svg>`;
}
function hover(l, s) {
  const lines = s.code.split('\n');
  const fs_ = s.size || 14.5, lh = Math.round(fs_ * 1.55);
  const code = lines.map((ln, i) => `<text x="28" y="${92 + i * lh}" xml:space="preserve">${hl(ln)}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs><radialGradient id="g" cx="85%" cy="100%" r="70%"><stop offset="0" stop-color="#2B3018"/><stop offset="1" stop-color="${BG}"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#g)"/>
<g opacity=".08">${nest(l, 250, 250, 190)}</g>
<circle cx="32" cy="36" r="5" fill="${LIME}"/><circle cx="50" cy="36" r="5" fill="#3A3E2E"/><circle cx="68" cy="36" r="5" fill="#3A3E2E"/>
<text x="88" y="40.5" font-family="Consolas,'JetBrains Mono',Menlo,monospace" font-size="12.5" fill="${MUTE}">${esc(s.file)}</text>
${nest(l, W - 58, 20, 32)}
<line x1="0" y1="62" x2="${W}" y2="62" stroke="#2C3022"/>
<g font-family="Consolas,'JetBrains Mono',Menlo,monospace" font-size="${fs_}" fill="${INK}">${code}</g>
<text x="28" y="${H - 30}" font-family="'Arial Black','Helvetica Neue',Arial,sans-serif" font-weight="900" font-size="${Math.min(26, Math.floor(215 / (s.name.length * 0.8)))}" letter-spacing="-0.5" fill="${LIME}">${esc(s.name.toUpperCase())}</text>
</svg>`;
}

const stacks = [
  { slug: 'java', name: 'Java', tag: 'core language', logo: ['java.svg'], file: 'Student.java', code:
`// model layer
public class Student {
  private final int id;
  private String name;
  private String branch;

  public Student(int id, String name) {
    this.id = id;
    this.name = name;
  }
}` },
  { slug: 'spring-boot', name: 'Spring Boot', tag: 'framework', logo: ['springboot.svg', { tint: '#6DB33F' }], file: 'App.java', code:
`@SpringBootApplication
public class App {

  public static void main(String[] args) {
    SpringApplication.run(App.class, args);
  }
}

// ./mvnw spring-boot:run
// Tomcat started on port 8080`, size: 13.5 },
  { slug: 'spring-security', name: 'Spring Security', tag: 'security', logo: ['springsecurity.svg', { tint: '#6DB33F' }], file: 'SecurityConfig.java', code:
`@Bean
SecurityFilterChain chain(HttpSecurity http)
    throws Exception {
  return http
    .authorizeHttpRequests(auth -> auth
      .requestMatchers("/api/auth/**")
      .permitAll()
      .anyRequest().authenticated())
    .build();
}`, size: 13.5 },
  { slug: 'jwt', name: 'JWT', tag: 'auth', logo: ['jwt.svg', { tint: INK }], file: 'JwtService.java', code:
`String token = Jwts.builder()
    .subject(user.getEmail())
    .issuedAt(new Date())
    .expiration(expiry)
    .signWith(key)
    .compact();

// Authorization: Bearer eyJhbGci...` },
  { slug: 'hibernate', name: 'Hibernate', tag: 'ORM', logo: ['hibernate.svg', { recolor: { '#59666c': '#9AA6AB' } }], file: 'Student.java', code:
`@Entity
@Table(name = "students")
public class Student {

  @Id
  @GeneratedValue
  private Long id;

  @Column(nullable = false)
  private String name;
}` },
  { slug: 'spring-jdbc', name: 'Spring JDBC', tag: 'data access', logo: ['spring.svg', { tint: '#6DB33F' }], file: 'StudentDao.java', code:
`List<Student> all = jdbc.query(
    "SELECT * FROM students",
    (rs, row) -> new Student(
        rs.getInt("id"),
        rs.getString("name")));

jdbc.update(
    "DELETE FROM students WHERE id = ?",
    id);` },
  { slug: 'mysql', name: 'MySQL', tag: 'database', logo: ['mysql.svg', { recolor: { '#00618A': '#4DA3D4' } }], file: 'mysql', code:
`mysql> SELECT id, name, branch
    -> FROM students
    -> WHERE branch = "CSE";
+----+---------+--------+
| id | name    | branch |
+----+---------+--------+
|  1 | Aarav   | CSE    |
|  2 | Diya    | CSE    |
+----+---------+--------+` },
  { slug: 'postgresql', name: 'PostgreSQL', tag: 'database', logo: ['postgresql.svg', { recolor: { '#336791': '#5B8FC7' } }], file: 'psql', code:
`college=# SELECT branch, COUNT(*)
college-#   FROM students
college-#   GROUP BY branch;

 branch | count
--------+-------
 CSE    |   120
 ECE    |    85
(2 rows)` },
  { slug: 'redis', name: 'Redis', tag: 'cache', logo: ['redis.svg'], file: 'redis-cli', code:
`127.0.0.1:6379> SET student:42 "Aarav"
OK
127.0.0.1:6379> EXPIRE student:42 300
(integer) 1
127.0.0.1:6379> GET student:42
"Aarav"
127.0.0.1:6379> TTL student:42
(integer) 297
127.0.0.1:6379> INCR api:hits
(integer) 1024` },
  { slug: 'rest-apis', name: 'REST APIs', tag: 'architecture', logo: [null, custom.rest], file: 'GET /api/v1/students/42', code:
`GET /api/v1/students/42
Accept: application/json

HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": 42,
  "name": "Rishabh",
  "branch": "CSE"
}` },
  { slug: 'microservices', name: 'Microservices', tag: 'architecture', logo: [null, custom.micro], file: 'docker-compose.yml', code:
`# one service per responsibility
services:
  api-gateway:
    build: ./gateway
    ports: ["8080:8080"]
  student-service:
    build: ./student-service
  course-service:
    build: ./course-service
  postgres:
    image: postgres:16`, size: 13.5 },
  { slug: 'maven', name: 'Maven', tag: 'build', logo: ['maven.svg', { tint: '#E8435A' }], file: 'terminal', code:
`$ mvn clean package

[INFO] Building student-mgmt 1.0
[INFO] --- compiler:compile ---
[INFO] --- surefire:test ---
[INFO] --- jar:jar ---
[INFO] BUILD SUCCESS` },
  { slug: 'junit', name: 'JUnit', tag: 'testing', logo: ['junit.svg', { tint: '#25A162' }], file: 'StudentServiceTest.java', code:
`@Test
void addsStudent() {
  service.add(new Student(1, "Asha"));

  assertEquals(1, service.count());
}

@Test
void rejectsEmptyName() {
  assertThrows(IllegalArgumentException.class,
    () -> new Student(2, ""));
}`, size: 13.5 },
  { slug: 'docker', name: 'Docker', tag: 'devops', logo: ['docker.svg'], file: 'terminal', code:
`$ docker build -t student-api .
$ docker run -d -p 8080:8080 student-api
$ docker ps

CONTAINER ID   IMAGE         STATUS
3f2a9c1e       student-api   Up 2 min`, size: 13.5 },
  { slug: 'git', name: 'Git & GitHub', tag: 'version control', logo: ['git.svg'], file: 'terminal', code:
`$ git checkout -b fix/null-check
$ git add .
$ git commit -m "fix: handle null name"
$ git push origin fix/null-check

→ Pull request opened
✔ Checks passed · merged` },
  { slug: 'linux', name: 'Linux', tag: 'OS', logo: ['linux.svg', { tint: '#FCC624' }], file: 'terminal', code:
`$ ssh dev@server
$ systemctl status student-api
● student-api.service
   Active: active (running)
$ tail -f /var/log/app.log
$ chmod +x deploy.sh && ./deploy.sh` },
  { slug: 'sql', name: 'SQL', tag: 'language', logo: [null, custom.sql], file: 'report.sql', code:
`SELECT branch,
       COUNT(*) AS total
FROM students
GROUP BY branch
HAVING COUNT(*) > 10
ORDER BY total DESC;` },
  { slug: 'python', name: 'Python', tag: 'language', logo: ['python.svg'], file: 'two_sum.py', code:
`def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i
    return []` },
  { slug: 'dsa', name: 'Data Structures', tag: 'DSA', logo: [null, custom.dsa], file: 'BinarySearch.java', code:
`// O(log n)
int search(int[] a, int x) {
  int lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    int mid = (lo + hi) >>> 1;
    if (a[mid] == x) return mid;
    if (a[mid] < x) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}` },
];

for (const s of stacks) {
  const l = s.logo[0] ? logo(s.logo[0], s.logo[1]) : s.logo[1];
  fs.writeFileSync(path.join(OUT, `${s.slug}.svg`), base(l));
  fs.writeFileSync(path.join(OUT, `${s.slug}-hover.svg`), hover(l, s));
}
fs.writeFileSync(path.join(__dirname, 'stack-order.json'), JSON.stringify(stacks.map((s) => ({ slug: s.slug, name: s.name }))));
console.log('wrote', stacks.length * 2, 'files to', OUT);
