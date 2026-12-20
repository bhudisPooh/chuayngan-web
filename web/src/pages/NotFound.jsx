import { Link } from 'react-router-dom'
import Layout from '../components/Layout.jsx'

export default function NotFound() {
  return (
    <Layout>
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">ไม่พบหน้านี้</h1>
        <p className="mt-2 text-stone-500">ลิงก์อาจไม่ถูกต้อง หรืองานนี้ถูกลบไปแล้ว</p>
        <Link to="/" className="btn-primary mt-6">กลับหน้าแรก</Link>
      </div>
    </Layout>
  )
}
