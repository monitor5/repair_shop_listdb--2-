import React, { useEffect, useMemo, useState } from 'react';
import { Layout, Typography, Table, Button as AntButton, Modal, Form, Input, Select, DatePicker, Space, message, Slider, Switch } from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import 'antd/dist/reset.css';
import axios from 'axios';
import { io, Socket } from 'socket.io-client';
import * as XLSX from 'xlsx';
import dayjs, { Dayjs } from 'dayjs';
import { API_BASE, SOCKET_URL } from './config.ts';
import { Line } from 'react-chartjs-2';
import type { Plugin } from 'chart.js';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title as ChartTitle,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ChartTitle,
  Tooltip,
  Legend
);

const { Header, Content, Footer } = Layout;
const { Title } = Typography;

export interface RepairRequest {
  id: number;
  model_name: string;
  customer_name: string;
  serial_number: string;
  address: string;
  phone_number: string;
  receipt_date: string;
  fault_description: string;
  status: string;
}

const STATUS_OPTIONS = ['접수', '진행중', '완료', '보류'];

const socket: Socket = io(SOCKET_URL, { transports: ['websocket'] });

function App() {
  const [data, setData] = useState<RepairRequest[]>([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm<any>();
  const [editingItem, setEditingItem] = useState<RepairRequest | null>(null);
  type EditableField = 'model_name' | 'customer_name' | 'serial_number' | 'address' | 'phone_number' | 'fault_description';
  const [editingCell, setEditingCell] = useState<{ id: number | null; key: EditableField | null; value: string }>({ id: null, key: null, value: '' });
  const initialColumnWidths: Record<string, number> = {
    id: 60,
    model_name: 160,
    customer_name: 140,
    serial_number: 140,
    address: 220,
    phone_number: 140,
    receipt_date: 140,
    fault_description: 280,
    status: 120,
    actions: 140,
  };
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>(initialColumnWidths);
  const getColWidth = (key: string): number => columnWidths[key] ?? initialColumnWidths[key] ?? 120;
  const [resizeTip, setResizeTip] = useState<{ visible: boolean; x: number; y: number; text: string }>({ visible: false, x: 0, y: 0, text: '' });

  const startResize = (key: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = (e as React.MouseEvent).clientX;
    const startWidth = getColWidth(key);
    const onMouseMove = (ev: MouseEvent) => {
      const delta = ev.clientX - startX;
      const nextWidth = Math.max(60, startWidth + delta);
      setColumnWidths(prev => ({ ...prev, [key]: nextWidth }));
      setResizeTip({
        visible: true,
        x: ev.clientX + 12,
        y: ev.clientY - 16,
        text: `${Math.round(nextWidth)} px`,
      });
    };
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      setResizeTip(prev => ({ ...prev, visible: false }));
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };
  const headerTitle = (label: string, key: string) => (
    <div className="resizable-header-title">
      <span>{label}</span>
      <span className="col-resize-edge" onMouseDown={startResize(key)} />
    </div>
  );

  // Filters
  const [searchText, setSearchText] = useState('');
  const [modelFilter, setModelFilter] = useState<string | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(null);
  const [pagination, setPagination] = useState<TablePaginationConfig>({ current: 1, pageSize: 10 });

  // Batch edit
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [batchStatus, setBatchStatus] = useState<string | undefined>(undefined);
  const [showChart, setShowChart] = useState<boolean>(false);
  const [legendFontSize, setLegendFontSize] = useState<number>(12);
  const [dataLabelFontSize, setDataLabelFontSize] = useState<number>(10);
  const [headerFontSize, setHeaderFontSize] = useState<number>(14);

  useEffect(() => {
    fetchData();
    socket.on('update', fetchData);
    return () => {
      socket.off('update', fetchData);
    };
  }, []);

  const fetchData = async (): Promise<void> => {
    const response = await axios.get<RepairRequest[]>(`${API_BASE}/repair_requests/`);
    setData(response.data);
  };

  const filteredData = useMemo(() => {
    const lower = searchText.trim().toLowerCase();
    return data.filter((r) => {
      const inSearch = !lower ||
        r.model_name.toLowerCase().includes(lower) ||
        r.customer_name.toLowerCase().includes(lower) ||
        r.serial_number.toLowerCase().includes(lower) ||
        r.address.toLowerCase().includes(lower) ||
        r.phone_number.toLowerCase().includes(lower) ||
        r.fault_description.toLowerCase().includes(lower);
      const inModel = !modelFilter || r.model_name === modelFilter;
      const inStatus = !statusFilter || r.status === statusFilter;
      const inDate = !dateRange || (dayjs(r.receipt_date).isAfter(dateRange[0].startOf('day')) && dayjs(r.receipt_date).isBefore(dateRange[1].endOf('day')));
      return inSearch && inModel && inStatus && inDate;
    });
  }, [data, searchText, modelFilter, statusFilter, dateRange]);

  const showModal = (): void => {
    setEditingItem(null);
    setIsModalVisible(true);
    // 기본값 설정: 상태=접수, 접수일=오늘
    form.resetFields();
    form.setFieldsValue({ status: '접수', receipt_date: dayjs() });
  };

  const handleEdit = (item: RepairRequest): void => {
    form.setFieldsValue({
      ...item,
      receipt_date: item.receipt_date ? dayjs(item.receipt_date) : dayjs(),
    } as any);
    setEditingItem(item);
    setIsModalVisible(true);
  };

  const handleDelete = async (id: number): Promise<void> => {
    await axios.delete(`${API_BASE}/repair_requests/${id}`);
  };

  const startEditCell = (record: RepairRequest, key: EditableField): void => {
    setEditingCell({ id: record.id, key, value: String((record as any)[key] ?? '') });
  };

  const saveEditCell = async (record: RepairRequest): Promise<void> => {
    if (editingCell.id !== record.id || !editingCell.key) {
      setEditingCell({ id: null, key: null, value: '' });
      return;
    }
    const trimmed = editingCell.value.trim();
    const currentVal = String((record as any)[editingCell.key] ?? '').trim();
    if (editingCell.key === 'phone_number') {
      const phoneRegex = /^0\d{1,2}-?\d{3,4}-?\d{4}$/;
      if (trimmed && !phoneRegex.test(trimmed)) {
        message.error('전화번호 형식이 올바르지 않습니다. 예: 010-1234-5678');
        return;
      }
    }
    if (trimmed === currentVal) {
      setEditingCell({ id: null, key: null, value: '' });
      return;
    }
    await axios.put(`${API_BASE}/repair_requests/${record.id}`, { [editingCell.key]: trimmed });
    setEditingCell({ id: null, key: null, value: '' });
  };

  const handleOk = (): void => {
    form.validateFields().then(async (values) => {
      const payload = {
        model_name: values.model_name,
        customer_name: values.customer_name,
        serial_number: values.serial_number,
        address: values.address,
        phone_number: values.phone_number,
        receipt_date: values.receipt_date ? (values.receipt_date as Dayjs).toISOString() : undefined,
        fault_description: values.fault_description,
        status: values.status || '접수',
      };
      if (editingItem) {
        await axios.put(`${API_BASE}/repair_requests/${editingItem.id}`, payload);
        setEditingItem(null);
      } else {
        await axios.post(`${API_BASE}/repair_requests/`, payload);
      }
      setIsModalVisible(false);
      form.resetFields();
    });
  };

  const handleCancel = (): void => {
    setIsModalVisible(false);
  };

  const exportToExcel = (): void => {
    const ws = XLSX.utils.json_to_sheet(filteredData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'RepairRequests');
    XLSX.writeFile(wb, 'repair_requests.xlsx');
  };

  const totalCount = filteredData.length;
  const chartData = {
    labels: filteredData.map((d: RepairRequest) => dayjs(d.receipt_date).format('YYYY-MM-DD')),
    datasets: [{
      label: '접수 건수',
      data: filteredData.map(() => 1),
      borderColor: 'rgb(75, 192, 192)',
      tension: 0.1,
      pointRadius: 2,
    }],
  };
  const dataPointTextLabels = useMemo(() => filteredData.map((r) => `[${r.id}] ${r.model_name} ${r.customer_name}`), [filteredData]);
  const dataPointLabelsPlugin: Plugin = {
    id: 'dataPointLabels',
    afterDatasetsDraw: (chart, _args, pluginOptions: any) => {
      const { ctx } = chart as any;
      const meta = chart.getDatasetMeta(0);
      const labels: string[] = pluginOptions?.labels || [];
      const fontSize: number = pluginOptions?.fontSize || 10;
      const color: string = pluginOptions?.color || '#666';
      ctx.save();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = color;
      ctx.font = `${fontSize}px sans-serif`;
      meta.data.forEach((element: any, index: number) => {
        const pos = element.tooltipPosition();
        const label = labels[index] || '';
        if (label) {
          ctx.fillText(label, pos.x + 4, pos.y - 6);
        }
      });
      ctx.restore();
    },
  };
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          font: { size: legendFontSize },
        },
      },
      title: { display: false },
      dataPointLabels: {
        fontSize: dataLabelFontSize,
        color: '#666',
        labels: dataPointTextLabels,
      },
    },
    scales: {
      x: { ticks: { font: { size: 10 } } },
      y: { ticks: { font: { size: 10 } } },
    },
  };

  const columns: ColumnsType<RepairRequest> = [
    { title: headerTitle('ID', 'id'), dataIndex: 'id', key: 'id', sorter: (a, b) => a.id - b.id, width: getColWidth('id'), onHeaderCell: () => ({ style: { width: getColWidth('id'), minWidth: getColWidth('id') } }) },
    {
      title: headerTitle('모델명', 'model_name'),
      dataIndex: 'model_name',
      key: 'model_name',
      sorter: (a, b) => a.model_name.localeCompare(b.model_name),
      width: getColWidth('model_name'),
      onHeaderCell: () => ({ style: { width: getColWidth('model_name'), minWidth: getColWidth('model_name') } }),
      render: (text: string, record: RepairRequest) => {
        const isEditing = editingCell.id === record.id && editingCell.key === 'model_name';
        if (isEditing) {
          return (
            <Input
              value={editingCell.value}
              onChange={(e) => setEditingCell({ ...editingCell, value: e.target.value })}
              onBlur={() => saveEditCell(record)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditingCell({ id: null, key: null, value: '' });
                if (e.key === 'Enter') void saveEditCell(record);
              }}
              autoFocus
            />
          );
        }
        return (
          <div style={{ cursor: 'text' }} onClick={(e) => { e.stopPropagation(); startEditCell(record, 'model_name'); }} onDoubleClick={(e) => { e.stopPropagation(); startEditCell(record, 'model_name'); }}>
            {text}
          </div>
        );
      },
    },
    {
      title: headerTitle('고객명', 'customer_name'),
      dataIndex: 'customer_name',
      key: 'customer_name',
      sorter: (a, b) => a.customer_name.localeCompare(b.customer_name),
      width: getColWidth('customer_name'),
      onHeaderCell: () => ({ style: { width: getColWidth('customer_name'), minWidth: getColWidth('customer_name') } }),
      render: (text: string, record: RepairRequest) => {
        const isEditing = editingCell.id === record.id && editingCell.key === 'customer_name';
        if (isEditing) {
          return (
            <Input
              value={editingCell.value}
              onChange={(e) => setEditingCell({ ...editingCell, value: e.target.value })}
              onBlur={() => saveEditCell(record)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditingCell({ id: null, key: null, value: '' });
                if (e.key === 'Enter') void saveEditCell(record);
              }}
              autoFocus
            />
          );
        }
        return (
          <div style={{ cursor: 'text' }} onClick={(e) => { e.stopPropagation(); startEditCell(record, 'customer_name'); }} onDoubleClick={(e) => { e.stopPropagation(); startEditCell(record, 'customer_name'); }}>
            {text}
          </div>
        );
      },
    },
    {
      title: headerTitle('시리얼', 'serial_number'),
      dataIndex: 'serial_number',
      key: 'serial_number',
      width: getColWidth('serial_number'),
      onHeaderCell: () => ({ style: { width: getColWidth('serial_number'), minWidth: getColWidth('serial_number') } }),
      render: (text: string, record: RepairRequest) => {
        const isEditing = editingCell.id === record.id && editingCell.key === 'serial_number';
        if (isEditing) {
          return (
            <Input
              value={editingCell.value}
              onChange={(e) => setEditingCell({ ...editingCell, value: e.target.value })}
              onBlur={() => saveEditCell(record)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditingCell({ id: null, key: null, value: '' });
                if (e.key === 'Enter') void saveEditCell(record);
              }}
              autoFocus
            />
          );
        }
        return (
          <div style={{ cursor: 'text' }} onClick={(e) => { e.stopPropagation(); startEditCell(record, 'serial_number'); }} onDoubleClick={(e) => { e.stopPropagation(); startEditCell(record, 'serial_number'); }}>
            {text}
          </div>
        );
      },
    },
    {
      title: headerTitle('주소', 'address'),
      dataIndex: 'address',
      key: 'address',
      width: getColWidth('address'),
      onHeaderCell: () => ({ style: { width: getColWidth('address'), minWidth: getColWidth('address') } }),
      render: (text: string, record: RepairRequest) => {
        const isEditing = editingCell.id === record.id && editingCell.key === 'address';
        if (isEditing) {
          return (
            <Input
              value={editingCell.value}
              onChange={(e) => setEditingCell({ ...editingCell, value: e.target.value })}
              onBlur={() => saveEditCell(record)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditingCell({ id: null, key: null, value: '' });
                if (e.key === 'Enter') void saveEditCell(record);
              }}
              autoFocus
            />
          );
        }
        return (
          <div style={{ cursor: 'text' }} onClick={(e) => { e.stopPropagation(); startEditCell(record, 'address'); }} onDoubleClick={(e) => { e.stopPropagation(); startEditCell(record, 'address'); }}>
            {text}
          </div>
        );
      },
    },
    {
      title: headerTitle('전화번호', 'phone_number'),
      dataIndex: 'phone_number',
      key: 'phone_number',
      width: getColWidth('phone_number'),
      onHeaderCell: () => ({ style: { width: getColWidth('phone_number'), minWidth: getColWidth('phone_number') } }),
      render: (text: string, record: RepairRequest) => {
        const isEditing = editingCell.id === record.id && editingCell.key === 'phone_number';
        if (isEditing) {
          return (
            <Input
              value={editingCell.value}
              onChange={(e) => setEditingCell({ ...editingCell, value: e.target.value })}
              onBlur={() => saveEditCell(record)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditingCell({ id: null, key: null, value: '' });
                if (e.key === 'Enter') void saveEditCell(record);
              }}
              autoFocus
              placeholder="예: 010-1234-5678"
            />
          );
        }
        return (
          <div style={{ cursor: 'text' }} onClick={(e) => { e.stopPropagation(); startEditCell(record, 'phone_number'); }} onDoubleClick={(e) => { e.stopPropagation(); startEditCell(record, 'phone_number'); }}>
            {text}
          </div>
        );
      },
    },
    { title: headerTitle('접수일', 'receipt_date'), dataIndex: 'receipt_date', key: 'receipt_date', sorter: (a, b) => dayjs(a.receipt_date).unix() - dayjs(b.receipt_date).unix(), width: getColWidth('receipt_date'), onHeaderCell: () => ({ style: { width: getColWidth('receipt_date'), minWidth: getColWidth('receipt_date') } }) },
    {
      title: headerTitle('고장내용', 'fault_description'),
      dataIndex: 'fault_description',
      key: 'fault_description',
      width: getColWidth('fault_description'),
      onHeaderCell: () => ({ style: { width: getColWidth('fault_description'), minWidth: getColWidth('fault_description') } }),
      ellipsis: true,
      render: (text: string, record: RepairRequest) => {
        const isEditing = editingCell.id === record.id && editingCell.key === 'fault_description';
        if (isEditing) {
          return (
            <Input.TextArea
              autoSize={{ minRows: 1, maxRows: 4 }}
              value={editingCell.value}
              onChange={(e) => setEditingCell({ ...editingCell, value: e.target.value })}
              onBlur={() => saveEditCell(record)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditingCell({ id: null, key: null, value: '' });
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void saveEditCell(record);
                }
              }}
              autoFocus
            />
          );
        }
        return (
          <div
            style={{ cursor: 'text', whiteSpace: 'pre-wrap' }}
            onClick={(e) => { e.stopPropagation(); startEditCell(record, 'fault_description'); }}
            onDoubleClick={(e) => { e.stopPropagation(); startEditCell(record, 'fault_description'); }}
            title="클릭 또는 더블클릭하여 편집"
          >
            {text}
          </div>
        );
      },
    },
    {
      title: headerTitle('상태', 'status'), dataIndex: 'status', key: 'status',
      filters: STATUS_OPTIONS.map(s => ({ text: s, value: s })),
      onFilter: (value, record) => record.status === value,
      width: getColWidth('status'),
      onHeaderCell: () => ({ style: { width: getColWidth('status'), minWidth: getColWidth('status') } }),
      render: (_, record) => (
        <div className="status-cell">
          <Select
            value={record.status}
            title={record.status}
            onChange={async (v) => {
              await axios.put(`${API_BASE}/repair_requests/${record.id}`, { status: v });
            }}
            options={STATUS_OPTIONS.map(s => ({ label: s, value: s }))}
            style={{ width: 120 }}
            className="status-select"
          />
          <span className="status-text">{record.status}</span>
        </div>
      ),
    },
    {
      title: headerTitle('Actions', 'actions'),
      key: 'actions',
      width: getColWidth('actions'),
      onHeaderCell: () => ({ style: { width: getColWidth('actions'), minWidth: getColWidth('actions') } }),
      render: (_: unknown, record: RepairRequest) => (
        <Space>
          <AntButton onClick={() => handleEdit(record)}>Edit</AntButton>
          <AntButton danger onClick={() => handleDelete(record.id)}>Delete</AntButton>
        </Space>
      ),
    },
  ];

  const models = useMemo(() => Array.from(new Set(data.map(d => d.model_name))), [data]);

  const rowSelection = {
    selectedRowKeys,
    onChange: (keys: React.Key[]) => setSelectedRowKeys(keys),
  };

  const applyBatchStatus = async () => {
    if (!batchStatus) {
      message.warning('변경할 상태를 선택하세요.');
      return;
    }
    const selected = filteredData.filter(r => selectedRowKeys.includes(r.id));
    await Promise.all(selected.map(r => axios.put(`${API_BASE}/repair_requests/${r.id}`, { status: batchStatus })));
    setSelectedRowKeys([]);
    setBatchStatus(undefined);
  };

  return (
    <Layout className="layout" style={{ minHeight: '100vh' }}>
      <Header style={{ padding: '6px 24px' }}>
        <Title style={{ color: 'white', margin: '4px 0' }}>수리 List DB</Title>
      </Header>
      <Content style={{ padding: '8px 24px' }}>
        <Space style={{ marginBottom: 16 }} wrap>
          <Input.Search allowClear placeholder="검색(모델/이름/시리얼/주소/전화/고장내용)" onSearch={setSearchText} onChange={e => setSearchText(e.target.value)} style={{ width: 360 }} />
          <Select
            allowClear
            placeholder="모델 필터"
            options={models.map(m => ({ label: m, value: m }))}
            value={modelFilter}
            onChange={setModelFilter}
            style={{ width: 160 }}
          />
          <Select
            allowClear
            placeholder="상태 필터"
            options={STATUS_OPTIONS.map(s => ({ label: s, value: s }))}
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 140 }}
          />
          <DatePicker.RangePicker onChange={(v) => setDateRange(v as any)} />
          <AntButton type="primary" onClick={showModal}>신규 접수</AntButton>
          <AntButton onClick={exportToExcel}>Excel 다운로드</AntButton>
          <AntButton onClick={() => window.print()}>인쇄</AntButton>
          <Space size={8} align="center">
            <span style={{ color: '#666' }}>접수량 표시</span>
            <Switch size="small" checked={showChart} onChange={setShowChart} />
          </Space>
          <Space size={8} align="center">
            <span style={{ color: '#666' }}>목록 레이블 크기</span>
            <Slider
              min={10}
              max={24}
              step={1}
              value={headerFontSize}
              onChange={(v) => setHeaderFontSize(v as number)}
              style={{ width: 160 }}
            />
          </Space>
        </Space>

        {showChart && (
          <div style={{ marginBottom: 12 }}>
            <Space size="small" align="center" style={{ marginBottom: 6 }}>
              <span style={{ color: '#666' }}>상단 레이블 크기</span>
              <Slider
                min={8}
                max={24}
                step={1}
                value={legendFontSize}
                onChange={(v) => setLegendFontSize(v as number)}
                style={{ width: 180 }}
              />
              <span style={{ color: '#666', marginLeft: 8 }}>포인트 라벨 크기</span>
              <Slider
                min={8}
                max={24}
                step={1}
                value={dataLabelFontSize}
                onChange={(v) => setDataLabelFontSize(v as number)}
                style={{ width: 180 }}
              />
            </Space>
            <div style={{ height: 180 }}>
              <Line data={chartData} options={chartOptions as any} plugins={[dataPointLabelsPlugin]} />
            </div>
          </div>
        )}

        <Space style={{ marginBottom: 8 }} wrap>
          <Select
            placeholder="선택 항목 상태 변경"
            options={STATUS_OPTIONS.map(s => ({ label: s, value: s }))}
            value={batchStatus}
            onChange={setBatchStatus}
            style={{ width: 180 }}
          />
          <AntButton onClick={applyBatchStatus} disabled={!selectedRowKeys.length}>적용</AntButton>
        </Space>

        <div className="print-header">수리 접수 목록</div>
        <div className="print-info">인쇄일: {new Date().toLocaleDateString('ko-KR')}</div>
        
        {/* 인쇄 전용 테이블 */}
        <div className="print-only-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>모델명</th>
                <th>고객명</th>
                <th>시리얼</th>
                <th>주소</th>
                <th>전화번호</th>
                <th>접수일</th>
                <th>고장내용</th>
                <th>상태</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map((record) => (
                <tr key={record.id}>
                  <td>{record.id}</td>
                  <td>{record.model_name}</td>
                  <td>{record.customer_name}</td>
                  <td>{record.serial_number}</td>
                  <td>{record.address}</td>
                  <td>{record.phone_number}</td>
                  <td>{record.receipt_date}</td>
                  <td>{record.fault_description}</td>
                  <td>{record.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        <div
          className="table-font-size-controller screen-only"
          style={{ ['--table-header-font-size' as any]: `${headerFontSize}px` } as React.CSSProperties}
        >
        <Table
          columns={columns}
          dataSource={filteredData}
          rowKey="id"
          rowSelection={rowSelection}
          pagination={pagination}
          onChange={(pg) => setPagination(pg)}
          scroll={{ x: 'max-content' }}
          className="print-table"
        />
        {resizeTip.visible && (
          <div
            style={{
              position: 'fixed',
              left: resizeTip.x,
              top: resizeTip.y,
              background: 'rgba(0,0,0,0.75)',
              color: '#fff',
              padding: '2px 6px',
              borderRadius: 4,
              fontSize: 12,
              pointerEvents: 'none',
              zIndex: 9999,
            }}
          >
            {resizeTip.text}
          </div>
        )}
        </div>
        {/* 하단에 작은 숫자로만 총 접수 건수 표시 */}
        <div style={{ marginTop: 8, fontSize: 12, color: '#999', textAlign: 'right' }}>{totalCount}</div>
        <Modal title={editingItem ? '편집' : '신규 수리 접수'} open={isModalVisible} onOk={handleOk} onCancel={handleCancel}>
          <Form form={form} layout="vertical">
            <Form.Item name="model_name" label="모델명" rules={[{ required: true }]}>
              <Input allowClear />
            </Form.Item>
            <Form.Item name="customer_name" label="이름" rules={[{ required: true }]}>
              <Input allowClear />
            </Form.Item>
            <Form.Item name="serial_number" label="제조번호" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="address" label="주소" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="phone_number" label="전화번호" rules={[{ required: true, pattern: /^0\d{1,2}-?\d{3,4}-?\d{4}$/, message: '전화번호 형식이 올바르지 않습니다.' }]}>
              <Input placeholder="예: 010-1234-5678" />
            </Form.Item>
            <Form.Item name="receipt_date" label="접수일" rules={[{ required: true }]}>                
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="fault_description" label="고장내용" rules={[{ required: true }]}>
              <Input.TextArea />
            </Form.Item>
            <Form.Item name="status" label="상태" initialValue="접수">
              <Select options={STATUS_OPTIONS.map(s => ({ label: s, value: s }))} />
            </Form.Item>
          </Form>
        </Modal>
      </Content>
      <Footer style={{ textAlign: 'center' }}>repair list db 2025.08 test build</Footer>
    </Layout>
  );
}

const printStyle = document.createElement('style');
printStyle.innerHTML = `
  @media print {
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    
    body {
      margin: 0 !important;
      padding: 0 !important;
      font-family: 'Malgun Gothic', '맑은 고딕', sans-serif !important;
      background: white !important;
    }
    
    /* 화면용 요소들 모두 숨기기 */
    .screen-only,
    .ant-layout-header,
    .ant-layout-footer,
    .ant-space,
    .ant-btn,
    .ant-select,
    .ant-slider,
    .ant-modal-root,
    .ant-message,
    .ant-notification,
    .ant-spin-nested-loading,
    .ant-input-search,
    .ant-pagination,
    .ant-table-selection-column,
    .ant-checkbox-wrapper,
    .ant-picker,
    button,
    .ant-switch,
    canvas,
    .table-font-size-controller {
      display: none !important;
    }
    
    .ant-layout {
      background: white !important;
      padding: 0 !important;
      margin: 0 !important;
    }
    
    .ant-layout-content {
      margin: 0 !important;
      padding: 15px !important;
      background: white !important;
    }
    
    /* 인쇄 헤더 정보 */
    .print-header {
      display: block !important;
      text-align: center !important;
      margin-bottom: 20px !important;
      font-size: 18px !important;
      font-weight: bold !important;
      color: #000 !important;
      border-bottom: 2px solid #000 !important;
      padding-bottom: 10px !important;
    }
    
    .print-info {
      display: block !important;
      text-align: right !important;
      margin-bottom: 15px !important;
      font-size: 12px !important;
      color: #000 !important;
    }
    
    /* 인쇄 전용 테이블 스타일 */
    .print-only-table {
      display: block !important;
      width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
    }
    
    .print-only-table table {
      width: 100% !important;
      border-collapse: collapse !important;
      border: 2px solid #000 !important;
      font-size: 10px !important;
      background: white !important;
    }
    
    .print-only-table th {
      background: #e6e6e6 !important;
      border: 1px solid #000 !important;
      padding: 8px 4px !important;
      font-weight: bold !important;
      text-align: center !important;
      color: #000 !important;
      font-size: 11px !important;
      white-space: nowrap !important;
      vertical-align: middle !important;
    }
    
    .print-only-table td {
      border: 1px solid #000 !important;
      padding: 6px 4px !important;
      color: #000 !important;
      font-size: 10px !important;
      line-height: 1.3 !important;
      vertical-align: top !important;
      word-break: break-word !important;
      overflow-wrap: break-word !important;
      background: white !important;
    }
    
    .print-only-table tr:nth-child(even) td {
      background: #f8f8f8 !important;
    }
    
    /* 컬럼 너비 설정 */
    .print-only-table th:nth-child(1),
    .print-only-table td:nth-child(1) {
      width: 40px !important;
      text-align: center !important;
    }
    
    .print-only-table th:nth-child(2),
    .print-only-table td:nth-child(2) {
      width: 120px !important;
    }
    
    .print-only-table th:nth-child(3),
    .print-only-table td:nth-child(3) {
      width: 80px !important;
    }
    
    .print-only-table th:nth-child(4),
    .print-only-table td:nth-child(4) {
      width: 100px !important;
    }
    
    .print-only-table th:nth-child(5),
    .print-only-table td:nth-child(5) {
      width: 150px !important;
    }
    
    .print-only-table th:nth-child(6),
    .print-only-table td:nth-child(6) {
      width: 100px !important;
    }
    
    .print-only-table th:nth-child(7),
    .print-only-table td:nth-child(7) {
      width: 90px !important;
      text-align: center !important;
    }
    
    .print-only-table th:nth-child(8),
    .print-only-table td:nth-child(8) {
      width: 200px !important;
    }
    
    .print-only-table th:nth-child(9),
    .print-only-table td:nth-child(9) {
      width: 60px !important;
      text-align: center !important;
    }
    
    /* 페이지 설정 */
    @page {
      margin: 1.5cm 1cm;
      size: A4 landscape;
    }
    
    /* 테이블 페이지 나누기 설정 */
    .print-only-table table {
      page-break-inside: auto !important;
    }
    
    .print-only-table thead {
      display: table-header-group !important;
    }
    
    .print-only-table tbody {
      display: table-row-group !important;
    }
    
    .print-only-table tr {
      page-break-inside: avoid !important;
      page-break-after: auto !important;
    }
    
    /* 총 건수 표시 */
    .ant-layout-content > div:last-child {
      display: block !important;
      text-align: right !important;
      margin-top: 15px !important;
      font-size: 12px !important;
      color: #000 !important;
      font-weight: bold !important;
    }
    
    .ant-layout-content > div:last-child::before {
      content: '총 접수 건수: ' !important;
    }
  }
  
  /* 일반 화면에서는 인쇄 관련 요소 숨기기 */
  .print-header, .print-info, .print-only-table {
    display: none;
  }
`;
document.head.appendChild(printStyle);

export default App;
