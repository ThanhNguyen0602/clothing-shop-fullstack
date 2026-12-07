import {useEffect,useState} from 'react';import {Container,Table,Button,Alert} from 'react-bootstrap';import {Link} from 'react-router-dom';import api,{apiError} from '../../utils/axiosClient';
const ManageReviews = () => {const [items,setItems]=useState([]),[error,setError]=useState('');const refresh=()=>api.get('reviews/management').then(r=>setItems(r.data.data)).catch(e=>setError(apiError(e)));useEffect(()=>{refresh();},[]);
 const toggle=async i=>{try{await api.patch(`reviews/${i.id}/status`,{status:i.status==='visible'?'hidden':'visible'});refresh();}catch(e){setError(apiError(e));}};
 return <Container className="py-4"><h1 className="page-title">Kiểm duyệt đánh giá</h1><Link to="/management">← Dashboard</Link>{error&&<Alert variant="danger">{error}</Alert>}<div className="table-responsive mt-3"><Table><thead><tr><th>Khách</th><th>Sản phẩm</th><th>Sao</th><th>Nội dung</th><th>Trạng thái</th><th></th></tr></thead><tbody>{items.map(x=><tr key={x.id}><td>{x.user_name}</td><td>{x.product_name}</td><td>{x.rating}⭐</td><td>{x.content}</td><td>{x.status}</td><td><Button size="sm" variant="outline-dark" onClick={()=>toggle(x)}>{x.status==='visible'?'Ẩn':'Khôi phục'}</Button></td></tr>)}</tbody></Table></div></Container>;
};

export default ManageReviews;
