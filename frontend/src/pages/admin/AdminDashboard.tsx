import { useEffect, useState } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { ThresholdConfig, ModelVersion, Rule } from '@/lib/types';
import { fetchThresholds, fetchModelVersions, fetchRules } from '@/lib/api';
import { mockUsers } from '@/lib/mock-data';
import { useToast } from '@/hooks/use-toast';
import { Settings, Users, Brain, BookOpen, Save } from 'lucide-react';

const AdminDashboard = () => {
  const { toast } = useToast();
  const [thresholds, setThresholds] = useState<ThresholdConfig[]>([]);
  const [models, setModels] = useState<ModelVersion[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);

  useEffect(() => {
    Promise.all([fetchThresholds(), fetchModelVersions(), fetchRules()]).then(([t, m, r]) => {
      setThresholds(t);
      setModels(m);
      setRules(r);
    });
  }, []);

  const handleThresholdChange = (id: string, value: string) => {
    setThresholds(prev => prev.map(t => t.id === id ? { ...t, value: parseFloat(value) || 0 } : t));
  };

  const handleRuleToggle = (id: string) => {
    setRules(prev => prev.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r));
  };

  const handleSave = () => {
    toast({ title: 'Settings saved', description: 'Configuration has been updated.' });
  };

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Admin Panel</h1>
            <p className="text-sm text-muted-foreground">System configuration and management</p>
          </div>
          <Button onClick={handleSave}><Save className="mr-2 h-4 w-4" /> Save Changes</Button>
        </div>

        <Tabs defaultValue="thresholds">
          <TabsList>
            <TabsTrigger value="thresholds"><Settings className="mr-1.5 h-3.5 w-3.5" />Thresholds</TabsTrigger>
            <TabsTrigger value="users"><Users className="mr-1.5 h-3.5 w-3.5" />Users</TabsTrigger>
            <TabsTrigger value="models"><Brain className="mr-1.5 h-3.5 w-3.5" />Models</TabsTrigger>
            <TabsTrigger value="rules"><BookOpen className="mr-1.5 h-3.5 w-3.5" />Rules</TabsTrigger>
          </TabsList>

          <TabsContent value="thresholds" className="mt-6 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Risk Thresholds</CardTitle>
                <CardDescription>Configure scoring thresholds for automated decisions</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {thresholds.map(t => (
                  <div key={t.id} className="flex items-center gap-4 p-3 rounded-md border bg-muted/20">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{t.name}</p>
                      <p className="text-xs text-muted-foreground">{t.description}</p>
                    </div>
                    <Input
                      type="number"
                      step="0.01"
                      className="w-28 text-right font-mono"
                      value={t.value}
                      onChange={e => handleThresholdChange(t.id, e.target.value)}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">User Management</CardTitle>
                <CardDescription>Manage platform users and roles</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockUsers.map(u => (
                      <TableRow key={u.id}>
                        <TableCell className="font-medium">{u.name}</TableCell>
                        <TableCell className="text-muted-foreground">{u.email}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize text-xs">{u.role.replace('_', ' ')}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-success/10 text-success text-xs">Active</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="models" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Model Versions</CardTitle>
                <CardDescription>ML model deployment history</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Version</TableHead>
                      <TableHead>Deployed</TableHead>
                      <TableHead>Accuracy</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {models.map(m => (
                      <TableRow key={m.id}>
                        <TableCell className="font-mono font-medium">{m.version}</TableCell>
                        <TableCell className="text-muted-foreground">{m.deployed_at}</TableCell>
                        <TableCell className="font-mono">{(m.accuracy * 100).toFixed(1)}%</TableCell>
                        <TableCell>
                          <Badge className={m.status === 'active' ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}>
                            {m.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rules" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Detection Rules</CardTitle>
                <CardDescription>Toggle rules on or off</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-1">
                  {rules.map(r => (
                    <div key={r.id} className="flex items-center justify-between p-3 rounded-md hover:bg-muted/30">
                      <div className="flex-1 mr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-medium">{r.name}</span>
                          <Badge variant="outline" className="text-xs">{r.category}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{r.description}</p>
                      </div>
                      <Switch checked={r.enabled} onCheckedChange={() => handleRuleToggle(r.id)} />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
};

export default AdminDashboard;
