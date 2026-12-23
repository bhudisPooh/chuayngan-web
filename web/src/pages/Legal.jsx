import { Link } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import Layout from '../components/Layout.jsx'
import { Seal } from '../components/Logo.jsx'
import { BOOK_KEEP_YEARS, SLIP_KEEP_DAYS } from '../lib/eventTypes.js'

// DRAFT: written by the team, not a lawyer. Have both pages reviewed before launch,
// and confirm the retention / refund numbers that are marked below.
// Our LINE Official Account: hosts and guests reach us here, also to use their data rights.
export const CONTACT = { id: '@261pdzti', url: 'https://line.me/R/ti/p/@261pdzti' }
// Who runs ช่วยงาน: one person, not a company. The legal pages carry the full name.
const OPERATOR = 'ภูดิส พลานุสนธิ์'
const UPDATED = '23 ธันวาคม 2569'

function Page({ title, children }) {
  return (
    <Layout>
      {import.meta.env.DEV && (
        <p className="no-print bg-[#F8EED6] px-4 py-2 text-center text-sm">
          ร่าง: ต้องให้ผู้รู้กฎหมายตรวจก่อนเปิดใช้จริง (เห็นเฉพาะตอนพัฒนา)
        </p>
      )}
      <article className="mx-auto max-w-[720px] px-[max(5vw,16px)] py-12 leading-relaxed [&_h2]:mt-9 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
        <h1 className="font-display text-[clamp(32px,5vw,44px)] font-semibold leading-tight">{title}</h1>
        <p className="!mt-2 text-sm text-muted">ปรับปรุงล่าสุด {UPDATED}</p>
        {children}
        <h2>ผู้ให้บริการ</h2>
        <p>ช่วยงานพัฒนาและดูแลโดย <b>{OPERATOR}</b> บุคคลธรรมดา ซึ่งเป็นผู้รับผิดชอบบริการและข้อมูลส่วนบุคคลในระบบนี้</p>
        <h2>ติดต่อเรา</h2>
        <div className="card mt-4 flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
          <Seal size={64} className="flex-none" />
          <div className="flex-1">
            <div className="text-lg font-semibold">LINE ช่วยงาน <span className="whitespace-nowrap text-muted">{CONTACT.id}</span></div>
            <div className="mt-1 text-[15px] text-muted">สอบถามการใช้งาน หรือขอดู แก้ ลบข้อมูล</div>
          </div>
          <a href={CONTACT.url} target="_blank" rel="noopener noreferrer" className="btn-dark flex-none no-underline">
            <MessageCircle size={20} aria-hidden="true" /> ทักแชต LINE
          </a>
        </div>
      </article>
    </Layout>
  )
}

export function Privacy() {
  return (
    <Page title="นโยบายความเป็นส่วนตัว">
      <p>
        ช่วยงานเป็นระบบรับซองและจดสมุดซองออนไลน์ แขกโอนเงินเข้าพร้อมเพย์ของเจ้าภาพโดยตรง
        ช่วยงานไม่ได้รับหรือถือเงินของแขก หน้านี้อธิบายว่าเราเก็บข้อมูลอะไร ใช้ทำอะไร และใครเห็น
      </p>

      <h2>ข้อมูลที่เราเก็บ</h2>
      <p><strong>ของเจ้าภาพ</strong></p>
      <ul>
        <li>ชื่อและรูปโปรไฟล์จากบัญชี LINE ที่ใช้เข้าสู่ระบบ</li>
        <li>รายละเอียดงาน: ชื่องาน ชื่อที่โชว์บนป้าย วันที่ สถานที่</li>
        <li>หมายเลขพร้อมเพย์และชื่อบัญชีที่ใช้รับซอง</li>
        <li>รูปที่อัปโหลดขึ้นป้าย</li>
        <li>ประวัติการชำระค่าบริการ เราไม่เก็บเลขบัตร ผู้ให้บริการรับชำระเงินเป็นผู้ดูแลข้อมูลบัตร</li>
      </ul>
      <p><strong>ของแขก</strong></p>
      <ul>
        <li>ชื่อที่แขกพิมพ์ และคำอวยพร</li>
        <li>ยอดเงินที่แจ้ง และรูปสลิปการโอน</li>
        <li>เวลาที่ส่งซอง</li>
      </ul>

      <h2>เราใช้ข้อมูลทำอะไร</h2>
      <ul>
        <li>แสดงสมุดซองให้เจ้าภาพ: ใครให้เท่าไร ยอดรวมเท่าไร</li>
        <li>ให้เจ้าภาพเทียบยอดที่แขกแจ้งกับรูปสลิป</li>
        <li>ติดต่อเจ้าภาพเรื่องบริการและค่าบริการ</li>
      </ul>
      <p>เราไม่ขายข้อมูล และไม่ใช้ข้อมูลแขกเพื่อโฆษณา</p>

      <h2>ใครเห็นข้อมูล</h2>
      <ul>
        <li>ข้อมูลแขกเห็นได้เฉพาะเจ้าภาพของงานนั้น</li>
        <li>หน้าที่แขกเปิดจาก QR แสดงเฉพาะชื่องาน ชื่อบนป้าย และบัญชีรับเงินของเจ้าภาพ</li>
        <li>เราส่งข้อมูลให้ผู้ให้บริการที่จำเป็นต่อการทำงานเท่านั้น เช่น ระบบเข้าสู่ระบบ LINE ที่เก็บข้อมูลบนคลาวด์ และระบบรับชำระเงิน</li>
      </ul>

      <h2>เก็บนานแค่ไหน</h2>
      {/* TODO: confirm these periods before launch */}
      <ul>
        <li>รูปสลิปของแขกเก็บไว้ {SLIP_KEEP_DAYS} วันนับจากวันงาน หรือวันที่ส่งซองถ้าส่งหลังวันงาน แล้วลบอัตโนมัติ</li>
        <li>สมุดซอง (ชื่อ คำอวยพร และยอด) เก็บไว้ {BOOK_KEEP_YEARS} ปีนับจากวันงาน หรือวันที่ส่งซองถ้าส่งหลังวันงาน แล้วลบอัตโนมัติ</li>
        <li>เจ้าภาพลบซอง รูป หรือทั้งงานเองได้ทุกเมื่อก่อนหน้านั้น</li>
        <li>สำเนาสำรองของระบบเข้ารหัสไว้ และลบภายใน 30 วัน ข้อมูลที่ลบแล้วจึงหมดไปจากสำเนาในเวลานั้น</li>
        <li>ข้อมูลการชำระค่าบริการเก็บตามที่กฎหมายภาษีกำหนด</li>
      </ul>

      <h2>สิทธิ์ของคุณ</h2>
      <p>
        ตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล คุณขอดู ขอแก้ ขอลบ หรือขอให้หยุดใช้ข้อมูลของคุณได้
        แขกขอผ่านเจ้าภาพของงาน หรือติดต่อเราโดยตรงก็ได้
      </p>
    </Page>
  )
}

export function Terms() {
  return (
    <Page title="เงื่อนไขการใช้บริการ">
      <h2>บริการของเรา</h2>
      <p>
        ช่วยงานเป็นเครื่องมือรับซองและจดสมุดซอง ไม่ใช่ธนาคารหรือผู้ให้บริการทางการเงิน
        เงินจากแขกโอนเข้าบัญชีพร้อมเพย์ของเจ้าภาพโดยตรง ช่วยงานไม่ได้รับ ถือ หรือหักเงินจากยอดซอง
      </p>

      <h2>ค่าบริการ</h2>
      <ul>
        <li>จ่ายครั้งเดียวต่องานตามแพ็กที่เลือก ดูราคาได้ที่ <Link to="/#pricing">หน้าราคา</Link></li>
        <li>อัปเกรดแพ็กระหว่างงานได้ จ่ายแค่ส่วนต่าง</li>
        <li>แขกที่เกินจำนวนในแพ็กยังใส่ซองได้ตามปกติ แต่ชื่อแขกส่วนที่เกินจะเปิดดูได้หลังอัปเกรด</li>
        {/* TODO: confirm refund rule before launch */}
        <li>ขอคืนค่าบริการเต็มจำนวนได้ ถ้ายังไม่มีซองโอนเข้ามาในงานนั้น ทัก LINE ช่วยงานก่อนลบงาน</li>
      </ul>

      <h2>หน้าที่ของเจ้าภาพ</h2>
      <ul>
        <li>กรอกพร้อมเพย์และชื่อบัญชีให้ถูกต้อง</li>
        <li>ตรวจยอดเงินเข้าบัญชีจริงด้วยตัวเอง ยอดในสมุดซองมาจากที่แขกแจ้งและสลิปที่แนบ</li>
        <li>ใช้รูปบุคคลบนป้ายเมื่อได้รับความยินยอมจากคนในรูป</li>
        <li>ใช้ข้อมูลแขกเพื่องานนั้นเท่านั้น</li>
      </ul>

      <h2>หน้าที่ของแขก</h2>
      <ul>
        <li>ใส่ชื่อและยอดเงินตามจริง และแนบสลิปที่เป็นของการโอนครั้งนั้น</li>
      </ul>

      <h2>ความรับผิดชอบ</h2>
      <p>
        การโอนเงินเกิดขึ้นระหว่างแอปธนาคารของแขกกับบัญชีของเจ้าภาพ ช่วยงานไม่สามารถยกเลิกหรือคืนเงินที่โอนไปแล้วได้
        ถ้าโอนผิด ให้ติดต่อเจ้าภาพหรือธนาคารของคุณ
      </p>

      <h2>การเปลี่ยนแปลงเงื่อนไข</h2>
      <p>เราอาจปรับเงื่อนไขนี้ และจะแจ้งเจ้าภาพที่มีงานอยู่ก่อนมีผล การเปลี่ยนแปลงไม่กระทบค่าบริการที่จ่ายไปแล้ว</p>

      <p className="!mt-6">อ่านเรื่องข้อมูลส่วนบุคคลได้ที่ <Link to="/privacy">นโยบายความเป็นส่วนตัว</Link></p>
    </Page>
  )
}
