import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { generateEmailByType, EmailData } from '@/utils/emailTemplateGenerator';
import { EmailTemplates } from '@/components/EmailTemplates';

const EmailTemplateDemo: React.FC = () => {
  const [emailData, setEmailData] = useState<EmailData>({
    candidateName: 'Khôi Minh Đặng',
    position: 'IT Staff',
    interviewDate: '15/08/2025 - 14:00',
    interviewLocation: '66 An Dương Vương, P. An Lạc, TP. HCM',
    interviewer: 'HR Manager',
    startDate: '01/09/2025',
    salary: '15,000,000 VNĐ/tháng',
    contactPerson: 'Chị Ngọc',
    contactPhone: '0919 534 349'
  });

  const [selectedType, setSelectedType] = useState<'INTERVIEW' | 'ACCEPT' | 'REJECT'>('ACCEPT');
  const [generatedHTML, setGeneratedHTML] = useState<string>('');

  const handleGenerateEmail = () => {
    const html = generateEmailByType(selectedType, emailData);
    setGeneratedHTML(html);
  };

  const handleInputChange = (field: keyof EmailData, value: string) => {
    setEmailData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleCopyHTML = () => {
    navigator.clipboard.writeText(generatedHTML);
    alert('HTML đã được copy vào clipboard!');
  };

  return (
    <div className="container mx-auto max-w-[1170px] p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Email Template Generator</h1>
        <p className="text-gray-600">
          Chuyển đổi email từ plaintext sang HTML với layout đẹp và chuyên nghiệp
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form Input */}
        <Card>
          <CardHeader>
            <CardTitle>Thông tin Email</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="emailType">Loại Email</Label>
              <Select value={selectedType} onValueChange={(value: any) => setSelectedType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INTERVIEW">Thư mời phỏng vấn</SelectItem>
                  <SelectItem value="ACCEPT">Thư mời nhận việc</SelectItem>
                  <SelectItem value="REJECT">Thư từ chối</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="candidateName">Tên ứng viên</Label>
              <Input
                id="candidateName"
                value={emailData.candidateName}
                onChange={(e) => handleInputChange('candidateName', e.target.value)}
                placeholder="Nhập tên ứng viên"
              />
            </div>

            <div>
              <Label htmlFor="position">Vị trí công việc</Label>
              <Input
                id="position"
                value={emailData.position}
                onChange={(e) => handleInputChange('position', e.target.value)}
                placeholder="Nhập vị trí công việc"
              />
            </div>

            {selectedType === 'INTERVIEW' && (
              <>
                <div>
                  <Label htmlFor="interviewDate">Thời gian phỏng vấn</Label>
                  <Input
                    id="interviewDate"
                    value={emailData.interviewDate}
                    onChange={(e) => handleInputChange('interviewDate', e.target.value)}
                    placeholder="VD: 15/08/2025 - 14:00"
                  />
                </div>
                <div>
                  <Label htmlFor="interviewer">Người phỏng vấn</Label>
                  <Input
                    id="interviewer"
                    value={emailData.interviewer}
                    onChange={(e) => handleInputChange('interviewer', e.target.value)}
                    placeholder="VD: HR Manager"
                  />
                </div>
              </>
            )}

            {selectedType === 'ACCEPT' && (
              <>
                <div>
                  <Label htmlFor="startDate">Ngày bắt đầu làm việc</Label>
                  <Input
                    id="startDate"
                    value={emailData.startDate}
                    onChange={(e) => handleInputChange('startDate', e.target.value)}
                    placeholder="VD: 01/09/2025"
                  />
                </div>
                <div>
                  <Label htmlFor="salary">Mức lương</Label>
                  <Input
                    id="salary"
                    value={emailData.salary}
                    onChange={(e) => handleInputChange('salary', e.target.value)}
                    placeholder="VD: 15,000,000 VNĐ/tháng"
                  />
                </div>
              </>
            )}

            <div>
              <Label htmlFor="interviewLocation">Địa điểm</Label>
              <Input
                id="interviewLocation"
                value={emailData.interviewLocation}
                onChange={(e) => handleInputChange('interviewLocation', e.target.value)}
                placeholder="Địa chỉ công ty"
              />
            </div>

            <div>
              <Label htmlFor="contactPerson">Người liên hệ</Label>
              <Input
                id="contactPerson"
                value={emailData.contactPerson}
                onChange={(e) => handleInputChange('contactPerson', e.target.value)}
                placeholder="VD: Chị Ngọc"
              />
            </div>

            <div>
              <Label htmlFor="contactPhone">Số điện thoại</Label>
              <Input
                id="contactPhone"
                value={emailData.contactPhone}
                onChange={(e) => handleInputChange('contactPhone', e.target.value)}
                placeholder="VD: 0919 534 349"
              />
            </div>

            <div className="flex gap-2">
              <Button onClick={handleGenerateEmail} className="flex-1">
                Tạo Email HTML
              </Button>
              {generatedHTML && (
                <Button onClick={handleCopyHTML} variant="outline">
                  Copy HTML
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Preview */}
        <Card>
          <CardHeader>
            <CardTitle>Preview Email</CardTitle>
          </CardHeader>
          <CardContent>
            {generatedHTML ? (
              <div className="border rounded-lg overflow-hidden">
                <div 
                  dangerouslySetInnerHTML={{ __html: generatedHTML }}
                  className="max-h-96 overflow-y-auto"
                />
              </div>
            ) : (
              <div className="text-center text-gray-500 py-8">
                Nhấn "Tạo Email HTML" để xem preview
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Template Examples */}
      <div className="mt-8">
        <Card>
          <CardHeader>
            <CardTitle>Template Examples</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="preview" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="preview">Preview</TabsTrigger>
                <TabsTrigger value="code">HTML Code</TabsTrigger>
              </TabsList>
              <TabsContent value="preview" className="mt-4">
                <EmailTemplates />
              </TabsContent>
              <TabsContent value="code" className="mt-4">
                <div className="bg-gray-100 p-4 rounded-lg">
                  <pre className="text-sm overflow-x-auto">
                    <code>{generatedHTML || 'Chưa có HTML được tạo'}</code>
                  </pre>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EmailTemplateDemo; 