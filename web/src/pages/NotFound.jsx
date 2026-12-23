import { Link } from 'react-router-dom'
import Layout from '../components/Layout.jsx'
import { Seal } from '../components/Logo.jsx'

export default function NotFound() {
  return (
    <Layout>
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
        <Seal size={72} />
        <h1 className="mt-4 font-display text-3xl font-semibold">ไม่พบหน้านี้</h1>
        <p className="mt-2 text-muted">ลิงก์อาจไม่ถูกต้อง หรืองานนี้ถูกลบไปแล้ว</p>
        <Link to="/" className="btn-primary mt-6 no-underline">กลับหน้าแรก</Link>
      </div>
    </Layout>
  )
}
