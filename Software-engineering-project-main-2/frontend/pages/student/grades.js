import StudentLayout from "../../components/studentScreen/StudentLayout";

export default function StudentGrades() {
  return (
    <StudentLayout>
      <h1>Grades</h1>

      <div
        style={{
          marginTop: 12,
          border: "1px solid #000",
          borderRadius: 8,
          padding: 16,
          background: "#fff",
          maxWidth: 500,
        }}
      >
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", borderBottom: "1px solid #000", padding: "8px 6px" }}>Course</th>
              <th style={{ textAlign: "right", borderBottom: "1px solid #000", padding: "8px 6px" }}>Grade</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ padding: "8px 6px", borderBottom: "1px solid #e5e7eb" }}>blank</td>
              <td style={{ padding: "8px 6px", textAlign: "right", borderBottom: "1px solid #e5e7eb" }}>? / 10</td>
            </tr>
            <tr>
              <td style={{ padding: "8px 6px", borderBottom: "1px solid #e5e7eb" }}>blank</td>
              <td style={{ padding: "8px 6px", textAlign: "right", borderBottom: "1px solid #e5e7eb" }}>? / 10</td>
            </tr>
          </tbody>
        </table>
      </div>
    </StudentLayout>
  );//we can make a loop here later depending on how many classes the student is in
}
