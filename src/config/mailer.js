import nodemailer from "nodemailer";

export const transporter= nodemailer.createTransport ({
host: process.env.SMTP_HOST,
port: Number(process.env.SMTP_PORT),
auth:{
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
},
});

export const enviarConfirmacionCompra = async (pedido)=>{
    await transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to: pedido.mail,
    subject: 'Confirmación de tu compra en FORJA GYM',
    text: `Hola ${pedido.nombre}, gracias por tu compra en FORJA GYM! Tu pedido: ${pedido.productos}. Total: ${pedido.total}. Entrega: ${pedido.entrega}`,
    });

    await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: process.env.EMAIL_GYM,
    subject: 'Se confirmó una compra en FORJA GYM',
    text: `Nueva compra de ${pedido.nombre} (${pedido.mail}), Pedido: ${pedido.productos}. Total: $${pedido.total}. Entrega: ${pedido.entrega}`,
});
};


