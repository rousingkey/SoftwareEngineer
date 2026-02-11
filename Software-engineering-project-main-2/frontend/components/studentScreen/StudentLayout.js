import Link from "next/link";

export default function StudentLayout({ children }) {
    return (
        <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", minHeight: "100vh" }}>
            <aside style={{ borderRight: "1px solid #000", padding: 16 }}>
                <h2 style={{ marginTop: 0 }}>Hello, Student</h2>(The student's name would go here, waiting on the database)
                <nav>
                    <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
                        <Link
                            href="/student"  
                            style={{
                                alignItems: "center",
                                display: "inline-flex",
                                justifyContent: "center",
                                marginBottom: 2,
                                marginTop: 8,
                                padding: "10px 16px",
                                borderRadius: 6,
                                border: "1px solid #000",
                                background: "#000",
                                color: "#fff",
                                fontSize: 18,                 
                                fontFamily: "Times New Roman, serif", 
                                textDecoration: "none",
                                cursor: "pointer",
                            }}
                        >
                            Home
                        </Link>
                        <Link
                            href="/student/grades"  
                            style={{
                                alignItems: "center",
                                display: "inline-flex",
                                justifyContent: "center",
                                marginBottom: 2,
                                padding: "10px 16px",
                                borderRadius: 6,
                                border: "1px solid #000",
                                background: "#000",
                                color: "#fff",
                                fontSize: 18,                 
                                fontFamily: "Times New Roman, serif", 
                                textDecoration: "none",
                                cursor: "pointer",
                            }}
                        >
                            Grades
                        </Link>
                        <Link
                            href="/student/quizzes"  
                            style={{
                                alignItems: "center",
                                display: "inline-flex",
                                justifyContent: "center",
                                marginBottom: 2,
                                padding: "10px 16px",
                                borderRadius: 6,
                                border: "1px solid #000",
                                background: "#000",
                                color: "#fff",
                                fontSize: 18,                 
                                fontFamily: "Times New Roman, serif", 
                                textDecoration: "none",
                                cursor: "pointer",
                            }}
                        >
                            Quizzes
                        </Link>
                        <Link
                            href="/student/exams"  
                            style={{
                                alignItems: "center",
                                display: "inline-flex",
                                justifyContent: "center",
                                marginBottom: 2,
                                padding: "10px 16px",
                                borderRadius: 6,
                                border: "1px solid #000",
                                background: "#000",
                                color: "#fff",
                                fontSize: 18,                 
                                fontFamily: "Times New Roman, serif", 
                                textDecoration: "none",
                                cursor: "pointer",
                            }}
                        >
                            Exams
                        </Link>
                        <Link
                            href="/student/help"  
                            style={{
                                alignItems: "center",
                                display: "inline-flex",
                                justifyContent: "center",
                                marginBottom: 2,
                                padding: "10px 16px",
                                borderRadius: 6,
                                border: "1px solid #000",
                                background: "#000",
                                color: "#fff",
                                fontSize: 18,                 
                                fontFamily: "Times New Roman, serif", 
                                textDecoration: "none",
                                cursor: "pointer",
                            }}
                        >
                            Help
                        </Link>
                    </ul>
                </nav>
            </aside>
            <main style={{ padding: 24 }}>{children}</main>
        </div>
    );
}