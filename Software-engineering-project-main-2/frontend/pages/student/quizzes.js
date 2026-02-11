import StudentLayout from "../../components/studentScreen/StudentLayout";

export default function StudentQuizzes() {
  return (
    <StudentLayout>
      <h1 style={{ 
        fontFamily: "Times New Roman, serif"
      }}>Quizzes</h1>

      <div
        style={{
          marginTop: 12,
          border: "1px solid #000",
          borderRadius: 8,
          padding: 16,
          background: "#fff",
          maxWidth: 900,
        }}
      >
        //right herer is where we would add in the quizzes the teacher has assigned
      </div>
    </StudentLayout>
  );
}
