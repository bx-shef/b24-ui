import type { Messages } from '../types/locale'
import { defineLocale } from '../composables/defineLocale'

export default defineLocale<Messages>({
  name: 'ภาษาไทย',
  code: 'th',
  locale: 'th',
  messages: {
    alert: {
      close: 'ปิด'
    },
    authForm: {
      hidePassword: 'ซ่อนรหัสผ่าน',
      separator: 'หรือ',
      showPassword: 'แสดงรหัสผ่าน',
      submit: 'ดำเนินการต่อ'
    },
    banner: {
      close: 'ปิด'
    },
    calendar: {
      label: 'วันที่ของกิจกรรม',
      monthPicker: 'ตัวเลือกเดือน',
      nextMonth: 'เดือนถัดไป',
      nextYear: 'ปีถัดไป',
      prevMonth: 'เดือนก่อนหน้า',
      prevYear: 'ปีก่อนหน้า',
      yearPicker: 'ตัวเลือกปี'
    },
    carousel: {
      roledescription: 'ภาพหมุนเวียน',
      slide: 'สไลด์',
      slideLabel: '{slide} จาก {total}',
      dots: 'เลือกสไลด์ที่จะแสดง',
      goto: 'ไปที่{slide}',
      next: 'ถัดไป',
      prev: 'ก่อนหน้า'
    },
    chatAttachment: {
      uploading: 'กำลังอัปโหลด',
      error: 'อัปโหลดไม่สำเร็จ'
    },
    chatMessages: {
      autoScroll: 'เลื่อนลงล่างสุด'
    },
    chatPrompt: {
      placeholder: 'พิมพ์ข้อความของคุณที่นี่…',
      queue: 'ข้อความที่รอคิว',
      sendNow: 'ส่งเลย',
      edit: 'แก้ไข',
      remove: 'ลบ'
    },
    chatPromptSubmit: {
      label: 'ส่ง',
      reload: 'ลองอีกครั้ง',
      stop: 'หยุดการสร้าง'
    },
    colorMode: {
      dark: 'มืด',
      light: 'สว่าง',
      switchToDark: 'เปลี่ยนเป็นโหมดมืด',
      switchToLight: 'เปลี่ยนเป็นโหมดสว่าง',
      system: 'ระบบ'
    },
    commandPalette: {
      back: 'กลับ',
      close: 'ปิด',
      noData: 'ไม่มีข้อมูล',
      noMatch: 'ไม่พบรายการที่ตรงกัน',
      placeholder: 'ป้อนคำสั่งหรือค้นหา…',
      results: 'ผลลัพธ์'
    },
    contentSearch: {
      links: 'ผลลัพธ์',
      search: 'ผลลัพธ์',
      theme: 'ธีม'
    },
    contentSearchButton: {
      label: 'ค้นหา…'
    },
    contentToc: {
      title: 'ในหน้านี้'
    },
    dateTimePicker: {
      backToDate: 'กลับไปที่วันที่',
      openPicker: 'เปิดตัวเลือก',
      hours: 'ชั่วโมง',
      minutes: 'นาที',
      presets: {
        today: 'วันนี้',
        tomorrow: 'พรุ่งนี้',
        endOfWeek: 'สิ้นสุดสัปดาห์',
        inAWeek: 'ในหนึ่งสัปดาห์',
        endOfMonth: 'สิ้นเดือน'
      }
    },
    dropdownMenu: {
      noMatch: 'ไม่มีข้อมูลที่ตรงกัน',
      search: 'ค้นหา…'
    },
    dashboardSearch: {
      theme: 'ธีม'
    },
    dashboardSearchButton: {
      label: 'ค้นหา…'
    },
    dashboardSidebarCollapse: {
      collapse: 'ย่อแถบด้านข้าง',
      expand: 'ขยายแถบด้านข้าง'
    },
    dashboardSidebarToggle: {
      close: 'ปิดแถบด้านข้าง',
      open: 'เปิดแถบด้านข้าง'
    },
    error: {
      clear: 'ลองอีกครั้ง'
    },
    fileUpload: {
      removeFile: 'ลบ{filename}'
    },
    header: {
      close: 'ปิดเมนู',
      open: 'เปิดเมนู'
    },
    inputMenu: {
      create: 'สร้าง"{label}"',
      noData: 'ไม่มีข้อมูล',
      noMatch: 'ไม่พบรายการที่ตรงกัน',
      trigger: 'แสดงตัวเลือก'
    },
    inputNumber: {
      decrement: 'ลดลง',
      increment: 'เพิ่มขึ้น',
      roledescription: 'ช่องตัวเลข'
    },
    listbox: {
      noData: 'ไม่มีข้อมูล',
      noMatch: 'ไม่มีข้อมูลที่ตรงกัน',
      search: 'ค้นหา…'
    },
    modal: {
      close: 'ปิด'
    },
    drawer: {
      close: 'ปิด'
    },
    editorEmojiMenu: {
      label: 'อีโมจิ'
    },
    editorMentionMenu: {
      label: 'การกล่าวถึง'
    },
    editorSuggestionMenu: {
      label: 'คำแนะนำ'
    },
    pagination: {
      first: 'หน้าแรก',
      label: 'การแบ่งหน้า',
      last: 'หน้าสุดท้าย',
      next: 'หน้าต่อไป',
      page: 'หน้า {page}',
      prev: 'หน้าที่แล้ว'
    },
    pricingTable: {
      caption: 'เปรียบเทียบแผนราคา'
    },
    prose: {
      codeCollapse: {
        closeText: 'ซ่อน',
        label: '{text} {name}',
        name: 'โค้ด',
        openText: 'แสดง'
      },
      collapsible: {
        closeText: 'ซ่อน',
        label: '{text} {name}',
        name: 'คุณสมบัติ',
        openText: 'แสดง'
      },
      pre: {
        copy: 'คัดลอกโค้ดไปยังคลิปบอร์ด',
        copied: 'คัดลอกแล้ว'
      },
      prompt: {
        copy: 'คัดลอกพรอมต์',
        copied: 'คัดลอกแล้ว',
        openIn: 'เปิดใน{name}'
      }
    },
    chatApproval: {
      approve: 'อนุมัติ',
      reject: 'ปฏิเสธ',
      approved: 'อนุมัติแล้ว',
      rejected: 'ปฏิเสธแล้ว',
      expired: 'หมดเวลา',
      invalid: 'ต้องตรวจสอบ',
      pending: 'กำลังรอ',
      running: 'กำลังดำเนินการ',
      success: 'เสร็จแล้ว',
      error: 'ล้มเหลว',
      before: 'ก่อน',
      after: 'หลัง'
    },
    chatFindBar: {
      search: 'ค้นหาในบทสนทนา',
      previous: 'ผลก่อนหน้า',
      next: 'ผลถัดไป',
      close: 'ปิดการค้นหา',
      noMatches: 'ไม่พบผลลัพธ์'
    },
    copyButton: {
      copy: 'คัดลอก',
      copied: 'คัดลอกแล้ว',
      error: 'คัดลอกไม่สำเร็จ',
      unavailable: 'คลิปบอร์ดไม่พร้อมใช้งาน'
    },
    chatAsk: {
      custom: 'คำตอบอื่น',
      send: 'ส่งคำตอบ',
      skip: 'ข้าม',
      skipped: 'ข้ามแล้ว',
      answered: 'ตอบแล้ว',
      expired: 'หมดเวลา'
    },
    chatTurn: {
      pending: 'กำลังรอคำตอบ',
      running: 'กำลังทำงาน',
      completed: 'เสร็จสิ้น',
      stopped: 'หยุดแล้ว',
      error: 'ข้อผิดพลาด',
      tools: 'เครื่องมือ: {count}'
    },
    chatReasoning: {
      thinking: 'กำลังคิด…',
      thought: 'คิดแล้ว',
      thoughtFor: 'ใช้เวลาคิด{duration}'
    },
    sidebar: {
      close: 'ปิด',
      toggle: 'สลับ'
    },
    selectMenu: {
      clear: 'ล้างการเลือก (Delete)',
      create: 'สร้าง"{label}"',
      noData: 'ไม่มีข้อมูล',
      noMatch: 'ไม่พบรายการที่ตรงกัน',
      search: 'ค้นหา…'
    },
    slideover: {
      close: 'ปิด'
    },
    table: {
      noData: 'ไม่มีข้อมูล'
    },
    toast: {
      close: 'ปิด'
    },
    sidebarLayout: {
      open: 'เปิดการนำทาง',
      close: 'ปิดการนำทาง',
      slideoverTitle: 'การนำทาง',
      slideoverDescription: 'การนำทางเนื้อหา'
    },
    breadcrumb: {
      label: 'เส้นทางนำทาง'
    },
    inputDate: {
      day: 'วัน',
      dayPeriod: 'ก่อนเที่ยง/หลังเที่ยง',
      empty: 'ว่าง',
      era: 'สมัย',
      hour: 'ชั่วโมง',
      minute: 'นาที',
      month: 'เดือน',
      second: 'วินาที',
      timeZoneName: 'เขตเวลา',
      year: 'ปี'
    },
    inputRating: {
      rate: 'ให้คะแนน {value} จาก {length}'
    },
    inputTime: {
      dayPeriod: 'ก่อนเที่ยง/หลังเที่ยง',
      hour: 'ชั่วโมง',
      minute: 'นาที',
      second: 'วินาที',
      timeZoneName: 'เขตเวลา'
    },
    pinInput: {
      input: 'รหัส PIN ตัวที่ {index} จาก {length}'
    },
    skeleton: {
      label: 'กำลังโหลด'
    },
    range: {
      max: 'สูงสุด',
      min: 'ต่ำสุด',
      thumb: 'ตัวเลื่อน',
      value: 'ค่าที่ {index} จาก {total}'
    },
    stepper: {
      announcement: 'ขั้นตอนที่ {step} จาก {total}',
      label: 'ความคืบหน้า'
    },
    toaster: {
      label: 'การแจ้งเตือน',
      viewport: 'การแจ้งเตือน ({hotkey})'
    }
  }
})
